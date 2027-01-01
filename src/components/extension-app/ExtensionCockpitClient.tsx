'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CalendarCheck,
  Compass,
  ExternalLink,
  KeyRound,
  Loader2,
  LogOut,
  Moon,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  X,
} from 'lucide-react';
import { COCKPIT_COPY } from './i18n';
import {
  authedFetch,
  type EtsyPageContext,
  type ExtensionLocale,
  type FillFormReport,
  type ListingDraftForFill,
  type PassiveSessionStats,
  type SyncProgressState,
} from './types';
import { AssistantTab } from './AssistantTab';
import { MyShopTab } from './MyShopTab';
import { DiscoverAiTab } from './DiscoverAiTab';
import { Assistant365Tab } from './Assistant365Tab';

type MainTab = 'assistant' | 'myshop' | 'discover' | 'plan365';

interface ExtensionCockpitClientProps {
  initialLocale: ExtensionLocale;
}

const DEFAULT_CONTEXT: EtsyPageContext = {
  pageKind: 'idle',
  url: '',
};

const DEFAULT_PASSIVE: PassiveSessionStats = {
  enabled: true,
  totalCaptures: 0,
  byCategory: {},
  lastCapturedAt: null,
};

const DEFAULT_SYNC: SyncProgressState = {
  status: 'idle',
};

function isAllowedBridgeOrigin(origin: string): boolean {
  if (!origin) return false;
  if (/^chrome-extension:\/\/[a-z]{32}$/i.test(origin)) return true;
  if (typeof window !== 'undefined' && origin === window.location.origin) return true;
  return false;
}

function resolveInitialParentOrigin(): string | null {
  if (typeof document === 'undefined' || !document.referrer) return null;
  try {
    const refOrigin = new URL(document.referrer).origin;
    if (isAllowedBridgeOrigin(refOrigin)) return refOrigin;
  } catch {
    return null;
  }
  return null;
}

export function ExtensionCockpitClient({ initialLocale }: ExtensionCockpitClientProps) {
  const [locale, setLocale] = useState<ExtensionLocale>(initialLocale);
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<MainTab>('assistant');
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Auth State
  const [token, setToken] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showManualToken, setShowManualToken] = useState(false);
  const [manualTokenInput, setManualTokenInput] = useState('');

  // Live Bridge State
  const [context, setContext] = useState<EtsyPageContext>(DEFAULT_CONTEXT);
  const [syncProgress, setSyncProgress] = useState<SyncProgressState>(DEFAULT_SYNC);
  const [passiveStats, setPassiveStats] = useState<PassiveSessionStats>(DEFAULT_PASSIVE);
  const [lastFormReport, setLastFormReport] = useState<FillFormReport | null>(null);
  const [lastReplyResult, setLastReplyResult] = useState<{ ok: boolean; error?: string } | null>(
    null
  );
  const [soldScanResults, setSoldScanResults] = useState<
    Array<{ listingId: number; salesCount: number; title?: string }>
  >([]);
  const [scanningSold, setScanningSold] = useState(false);
  const [shopRefreshTick, setShopRefreshTick] = useState(0);

  // Discover deep-link handoff state
  const [discoverSubTab, setDiscoverSubTab] = useState<'favs' | 'radar' | 'ai' | 'search'>('favs');
  const [discoverSearchQuery, setDiscoverSearchQuery] = useState<string>('');
  const [discoverAiPayload, setDiscoverAiPayload] = useState<{
    mode: 'keyword' | 'listing' | 'shop' | 'idea' | 'clone' | 'report';
    prompt: string;
    title?: string;
    tags?: string[];
  } | null>(null);

  const parentOriginRef = useRef<string | null>(null);
  const t = COCKPIT_COPY[locale];

  const postToHost = useCallback((message: Record<string, unknown>) => {
    if (typeof window === 'undefined' || window.parent === window) return;
    const targetOrigin = parentOriginRef.current || resolveInitialParentOrigin();
    if (!targetOrigin) return;
    window.parent.postMessage(message, targetOrigin);
  }, []);

  const verifyAuth = useCallback(async (candidateToken: string | null) => {
    try {
      const res = await authedFetch('/api/etsy/status', candidateToken);
      if (res.ok) {
        setAuthenticated(true);
        setAuthChecked(true);
        return true;
      }
    } catch {
      // Ignore network errors during initial auth check
    }
    setAuthenticated(false);
    setAuthChecked(true);
    return false;
  }, []);

  // Load saved UI preferences + listen to parent chrome-extension postMessage bridge
  useEffect(() => {
    parentOriginRef.current = resolveInitialParentOrigin();

    try {
      const savedTheme = window.localStorage.getItem('podsy_ext_theme');
      if (savedTheme === 'dark') setDarkMode(true);
      const savedLocale = window.localStorage.getItem('podsy_ext_locale');
      if (savedLocale === 'tr' || savedLocale === 'en' || savedLocale === 'id') {
        setLocale(savedLocale);
      }
    } catch {
      // Ignore localStorage restrictions
    }

    function onMessage(event: MessageEvent) {
      if (!isAllowedBridgeOrigin(event.origin)) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      parentOriginRef.current = event.origin;

      if (data.type === 'PODSY_INIT') {
        const incomingToken = typeof data.token === 'string' && data.token ? data.token : null;
        setToken(incomingToken);
        if (typeof data.passiveEnabled === 'boolean') {
          setPassiveStats((prev) => ({ ...prev, enabled: data.passiveEnabled }));
        }
        if (data.context && typeof data.context === 'object') {
          setContext(data.context as EtsyPageContext);
        }
        if (data.passiveStats && typeof data.passiveStats === 'object') {
          setPassiveStats((prev) => ({ ...prev, ...(data.passiveStats as PassiveSessionStats) }));
        }
        void verifyAuth(incomingToken);
      } else if (data.type === 'PODSY_CONTEXT_UPDATE' && data.context) {
        setContext(data.context as EtsyPageContext);
        setLastFormReport(null);
        setLastReplyResult(null);
      } else if (data.type === 'PODSY_SYNC_PROGRESS' && data.progress) {
        const prog = data.progress as SyncProgressState;
        setSyncProgress(prog);
        if (prog.status === 'done') {
          setShopRefreshTick((v) => v + 1);
        }
      } else if (data.type === 'PODSY_PASSIVE_STATS' && data.stats) {
        setPassiveStats((prev) => ({ ...prev, ...(data.stats as PassiveSessionStats) }));
      } else if (data.type === 'PODSY_FORM_FILL_RESULT' && data.report) {
        setLastFormReport(data.report as FillFormReport);
      } else if (data.type === 'PODSY_REPLY_INSERT_RESULT') {
        setLastReplyResult({
          ok: Boolean(data.ok),
          error: typeof data.error === 'string' ? data.error : undefined,
        });
      } else if (data.type === 'PODSY_SOLD_SCAN_RESULT') {
        setScanningSold(false);
        if (Array.isArray(data.items)) {
          setSoldScanResults(data.items);
        }
      }
    }

    window.addEventListener('message', onMessage);

    // Announce readiness to Chrome Side Panel host
    postToHost({ type: 'PODSY_IFRAME_READY' });

    // If opened standalone (not inside extension iframe), verify cookie/localStorage token
    const standaloneTimer = window.setTimeout(() => {
      setAuthChecked((already) => {
        if (!already) {
          let localTok: string | null = null;
          try {
            localTok = window.localStorage.getItem('podsy_ext_token');
          } catch {
            localTok = null;
          }
          if (localTok) setToken(localTok);
          void verifyAuth(localTok);
        }
        return already;
      });
    }, 650);

    return () => {
      window.removeEventListener('message', onMessage);
      window.clearTimeout(standaloneTimer);
    };
  }, [postToHost, verifyAuth]);

  function toggleTheme() {
    setDarkMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('podsy_ext_theme', next ? 'dark' : 'light');
      } catch {
        // Ignore
      }
      return next;
    });
  }

  function changeLocale(next: ExtensionLocale) {
    setLocale(next);
    try {
      window.localStorage.setItem('podsy_ext_locale', next);
    } catch {
      // Ignore
    }
  }

  function persistTokenAndUnlock(newToken: string) {
    setToken(newToken);
    setAuthenticated(true);
    setAuthError(null);
    try {
      window.localStorage.setItem('podsy_ext_token', newToken);
    } catch {
      // Ignore
    }
    postToHost({
      type: 'PODSY_SAVE_AUTH_TOKEN',
      token: newToken,
      apiBase: window.location.origin,
    });
  }

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/extension/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          label: 'PodsyPro Side Panel v3',
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.token) {
        setAuthError(json.error || t.auth.errorInvalid);
        return;
      }
      persistTokenAndUnlock(json.token);
    } catch {
      setAuthError(t.auth.errorInvalid);
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleOneClickSessionConnect() {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/extension/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: 'PodsyPro Side Panel v3' }),
      });
      const json = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok || !json.ok || !json.token) {
        setAuthError(json.error || t.auth.errorInvalid);
        return;
      }
      persistTokenAndUnlock(json.token);
    } catch {
      setAuthError(t.auth.errorInvalid);
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleManualTokenConnect() {
    const trimmed = manualTokenInput.trim();
    if (!trimmed.startsWith('psp_ext_')) {
      setAuthError(t.auth.errorInvalid);
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    const ok = await verifyAuth(trimmed);
    setAuthLoading(false);
    if (ok) {
      persistTokenAndUnlock(trimmed);
    } else {
      setAuthError(t.auth.errorInvalid);
    }
  }

  function handleDisconnect() {
    setToken(null);
    setAuthenticated(false);
    setSettingsOpen(false);
    try {
      window.localStorage.removeItem('podsy_ext_token');
    } catch {
      // Ignore
    }
    postToHost({ type: 'PODSY_CLEAR_AUTH_TOKEN' });
  }

  function handleStartSync() {
    setSyncProgress({ status: 'running', step: 1, totalSteps: 5, stepLabel: t.header.syncing });
    postToHost({
      type: 'PODSY_START_SHOP_SYNC',
      shopId: context.sellerShopId || null,
      shopName: context.sellerShopName || null,
    });
  }

  function handleTogglePassive(nextEnabled: boolean) {
    setPassiveStats((prev) => ({ ...prev, enabled: nextEnabled }));
    postToHost({ type: 'PODSY_TOGGLE_PASSIVE_SYNC', enabled: nextEnabled });
  }

  function handleInsertReply(text: string) {
    setLastReplyResult(null);
    postToHost({ type: 'PODSY_INSERT_MESSAGE_REPLY', text });
  }

  function handleFillListingForm(draft: ListingDraftForFill) {
    setLastFormReport(null);
    postToHost({ type: 'PODSY_FILL_LISTING_FORM', draft });
  }

  function handleScanShopSold(shopName: string, salesUrl?: string | null) {
    setScanningSold(true);
    setSoldScanResults([]);
    postToHost({ type: 'PODSY_SCAN_SHOP_SOLD', shopName, salesUrl: salesUrl || null });
  }

  function handleOpenExternalUrl(url: string) {
    if (window.parent !== window && parentOriginRef.current) {
      postToHost({ type: 'PODSY_OPEN_TAB', url });
      return;
    }
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.click();
  }

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="flex h-screen w-full flex-col overflow-hidden bg-[#F5F5F5] text-[#212121] dark:bg-[#0E0E10] dark:text-neutral-100">
        {/* COMPACT HEADER */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-neutral-200 bg-white px-3 py-2 dark:border-white/10 dark:bg-[#151518]">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#212121] font-display text-xs font-black text-white dark:bg-[#F1641E]">
              P
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-xs font-extrabold tracking-tight text-[#212121] dark:text-white">
                  Podsy<span className="text-[#F1641E]">Pro</span>
                </span>
                <span className="truncate rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                  {t.pageKindLabel[context.pageKind]}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {authenticated && (
              <button
                type="button"
                onClick={handleStartSync}
                disabled={syncProgress.status === 'running'}
                title={t.header.syncTooltip}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 transition hover:border-[#F1641E] hover:text-[#F1641E] disabled:opacity-50 dark:border-white/10 dark:text-neutral-200"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncProgress.status === 'running' ? 'animate-spin text-[#F1641E]' : ''}`}
                />
              </button>
            )}

            <select
              aria-label="Language"
              value={locale}
              onChange={(e) => changeLocale(e.target.value as ExtensionLocale)}
              className="h-7 rounded-lg border border-neutral-200 bg-white px-1.5 text-[11px] font-bold text-[#212121] focus:border-[#F1641E] focus:outline-none dark:border-white/10 dark:bg-[#0E0E10] dark:text-white"
            >
              <option value="tr">TR</option>
              <option value="en">EN</option>
              <option value="id">ID</option>
            </select>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/10"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            {authenticated && (
              <button
                type="button"
                onClick={() => setSettingsOpen((v) => !v)}
                aria-label={t.header.settings}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/10"
              >
                {settingsOpen ? <X className="h-3.5 w-3.5" /> : <Settings className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>
        </header>

        {/* SETTINGS DRAWER */}
        {settingsOpen && authenticated && (
          <div className="shrink-0 space-y-2.5 border-b border-neutral-200 bg-white px-3.5 py-3 text-xs dark:border-white/10 dark:bg-[#151518]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-bold text-[#212121] dark:text-white">{t.header.passiveSync}</p>
                <p className="text-[10px] text-neutral-500">{t.header.passiveSyncHint}</p>
              </div>
              <button
                type="button"
                onClick={() => handleTogglePassive(!passiveStats.enabled)}
                className={`relative h-5 w-9 rounded-full transition ${
                  passiveStats.enabled ? 'bg-[#F1641E]' : 'bg-neutral-300 dark:bg-white/20'
                }`}
              >
                <span
                  className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                    passiveStats.enabled ? 'translate-x-4.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
            <div className="flex items-center justify-between text-[11px] text-neutral-500">
              <span>{t.header.sessionCaptures}</span>
              <span className="font-mono font-bold text-[#212121] dark:text-white">
                {passiveStats.totalCaptures}
              </span>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleOpenExternalUrl(`${window.location.origin}/etsy`)}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-neutral-200 py-1.5 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-200"
              >
                <ExternalLink className="h-3 w-3" />
                {t.header.openWebPanel}
              </button>
              <button
                type="button"
                onClick={handleDisconnect}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-300"
              >
                <LogOut className="h-3 w-3" />
                {t.header.disconnect}
              </button>
            </div>
          </div>
        )}

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 overflow-y-auto p-3">
          {!authChecked ? (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-[#F1641E]" />
            </div>
          ) : !authenticated ? (
            <div className="mx-auto max-w-sm space-y-3 pt-2">
              <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#151518]">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/20">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h1 className="mt-3 font-display text-base font-extrabold text-[#212121] dark:text-white">
                  {t.auth.title}
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                  {t.auth.subtitle}
                </p>

                <form onSubmit={(e) => void handleEmailLogin(e)} className="mt-4 space-y-2.5">
                  <div>
                    <label className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
                      {t.auth.emailLabel}
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-[#212121] focus:border-[#F1641E] focus:outline-none dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
                      {t.auth.passwordLabel}
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-[#212121] focus:border-[#F1641E] focus:outline-none dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                    />
                  </div>
                  {authError && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {authError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1641E] py-2.5 text-xs font-bold text-white transition hover:bg-[#D95314] disabled:opacity-60"
                  >
                    {authLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {authLoading ? t.auth.loggingIn : t.auth.loginBtn}
                  </button>
                </form>

                <div className="mt-3 border-t border-neutral-100 pt-3 dark:border-white/10">
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={() => void handleOneClickSessionConnect()}
                    className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-2 text-xs font-bold text-[#212121] hover:border-[#F1641E] dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                  >
                    {t.auth.oneClickBtn}
                  </button>
                  <p className="mt-1 text-center text-[10px] text-neutral-500">
                    {t.auth.oneClickHint}
                  </p>
                </div>

                <div className="mt-3 text-center">
                  <button
                    type="button"
                    onClick={() => setShowManualToken((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-500 hover:text-[#F1641E]"
                  >
                    <KeyRound className="h-3 w-3" />
                    {t.auth.manualToggle}
                  </button>
                  {showManualToken && (
                    <div className="mt-2 flex gap-1.5">
                      <input
                        type="password"
                        value={manualTokenInput}
                        onChange={(e) => setManualTokenInput(e.target.value)}
                        placeholder={t.auth.tokenPlaceholder}
                        className="flex-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 font-mono text-xs text-[#212121] dark:border-white/15 dark:bg-[#0E0E10] dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleManualTokenConnect()}
                        className="rounded-lg bg-[#212121] px-3 py-1.5 text-xs font-bold text-white dark:bg-white dark:text-[#111114]"
                      >
                        {t.auth.connectTokenBtn}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'assistant' && (
                <AssistantTab
                  locale={locale}
                  token={token}
                  context={context}
                  syncProgress={syncProgress}
                  passiveStats={passiveStats}
                  lastFormReport={lastFormReport}
                  lastReplyInsertResult={lastReplyResult}
                  soldScanResults={soldScanResults}
                  scanningSold={scanningSold}
                  onStartSync={handleStartSync}
                  onInsertReply={handleInsertReply}
                  onFillListingForm={handleFillListingForm}
                  onScanShopSold={handleScanShopSold}
                  onQuickSearchTag={(tag) => {
                    setDiscoverSearchQuery(tag);
                    setDiscoverSubTab('search');
                    setActiveTab('discover');
                  }}
                  onOpenAiClone={(title, tags) => {
                    setDiscoverAiPayload({ mode: 'clone', prompt: title, title, tags });
                    setDiscoverSubTab('ai');
                    setActiveTab('discover');
                  }}
                  onOpenExternalUrl={handleOpenExternalUrl}
                />
              )}

              {activeTab === 'myshop' && (
                <MyShopTab
                  locale={locale}
                  token={token}
                  refreshTick={shopRefreshTick}
                  onStartSync={handleStartSync}
                  onOpenExternalUrl={handleOpenExternalUrl}
                />
              )}

              {activeTab === 'discover' && (
                <DiscoverAiTab
                  locale={locale}
                  token={token}
                  initialSubTab={discoverSubTab}
                  initialSearchQuery={discoverSearchQuery}
                  initialAiPayload={discoverAiPayload}
                  onOpenExternalUrl={handleOpenExternalUrl}
                />
              )}

              {activeTab === 'plan365' && (
                <Assistant365Tab
                  locale={locale}
                  token={token}
                  onOpenExternalUrl={handleOpenExternalUrl}
                />
              )}
            </>
          )}
        </main>

        {/* STICKY 4-TAB BOTTOM BAR */}
        {authenticated && (
          <nav className="grid shrink-0 grid-cols-4 border-t border-neutral-200 bg-white px-1 py-1 dark:border-white/10 dark:bg-[#151518]">
            {(
              [
                ['assistant', t.tabs.assistant, Sparkles],
                ['myshop', t.tabs.myShop, Store],
                ['discover', t.tabs.discover, Compass],
                ['plan365', t.tabs.plan365, CalendarCheck],
              ] as const
            ).map(([id, label, Icon]) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-bold transition ${
                    active
                      ? 'bg-[#FFF1EB] text-[#F1641E] dark:bg-[#F1641E]/15 dark:text-[#FF9B6B]'
                      : 'text-neutral-500 hover:text-[#212121] dark:text-neutral-400 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
