// PodsyPro Etsy Analyzer — Background Service Worker (Manifest V3)

let cachedDefaultApiBase = null;

async function getApiBaseUrl() {
  const stored = await chrome.storage.local.get(['podsy_api_base']);
  if (stored.podsy_api_base && isAllowedApiBase(stored.podsy_api_base)) {
    const cleaned = stored.podsy_api_base.replace(/\/+$/, '');
    if (cleaned === 'https://app.podsy.pro') {
      chrome.storage.local.set({ podsy_api_base: 'https://podsy.pro' }).catch(() => {});
      return 'https://podsy.pro';
    }
    return cleaned;
  }
  if (!cachedDefaultApiBase) {
    try {
      const res = await fetch(chrome.runtime.getURL('config.json'));
      const cfg = await res.json();
      if (cfg && isAllowedApiBase(cfg.apiBaseUrl)) {
        const cleanedCfg = cfg.apiBaseUrl.replace(/\/+$/, '');
        cachedDefaultApiBase =
          cleanedCfg === 'https://app.podsy.pro' ? 'https://podsy.pro' : cleanedCfg;
      }
    } catch {
      cachedDefaultApiBase = 'https://podsy.pro';
    }
  }
  return cachedDefaultApiBase || 'https://podsy.pro';
}

function isAllowedApiBase(raw) {
  if (typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:') return true;
    if (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function getExtensionToken() {
  const stored = await chrome.storage.local.get(['podsy_ext_token']);
  return typeof stored.podsy_ext_token === 'string' ? stored.podsy_ext_token : '';
}

function initSidePanelBehavior() {
  if (chrome.sidePanel?.setOptions) {
    chrome.sidePanel.setOptions({ enabled: true, path: 'sidepanel.html' }).catch(() => {});
  }
  if (chrome.sidePanel?.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  }
}

chrome.runtime.onInstalled.addListener(initSidePanelBehavior);
chrome.runtime.onStartup.addListener(initSidePanelBehavior);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message !== 'object') return false;

  if (message.type === 'OPEN_SIDEPANEL') {
    if (sender.tab && sender.tab.id && chrome.sidePanel?.open) {
      chrome.sidePanel.open({ tabId: sender.tab.id }).catch(() => {});
    }
    return false;
  }

  if (message.type === 'SYNC_SCRAPE_DATA') {
    syncToBackend(message.payload)
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Sync error' }));
    return true;
  }

  if (message.type === 'LOOKUP_PODSY') {
    lookupPodsy(message.params || {})
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Lookup error' }));
    return true;
  }

  if (message.type === 'START_SALES_ANALYSIS') {
    handleSalesAnalysis(message.salesUrl, message.shopName, message.shopId)
      .then((results) => sendResponse({ ok: true, results }))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Sales analysis failed' }));
    return true;
  }

  return false;
});

async function syncToBackend(payload) {
  const token = await getExtensionToken();
  if (!token) {
    return { ok: false, error: 'NO_TOKEN' };
  }
  const apiBase = await getApiBaseUrl();
  const res = await fetch(`${apiBase}/api/extension/sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload || {}),
  });
  const json = await res.json().catch(() => ({ ok: false }));
  if (!res.ok) {
    return { ok: false, status: res.status, error: json.error || `HTTP ${res.status}` };
  }
  return json;
}

async function lookupPodsy(params) {
  const token = await getExtensionToken();
  if (!token) {
    return { ok: false, error: 'NO_TOKEN' };
  }
  const apiBase = await getApiBaseUrl();
  const qs = new URLSearchParams();
  if (params.listingId) qs.set('listingId', String(params.listingId));
  if (params.shopName) qs.set('shopName', String(params.shopName));
  if (params.keyword) qs.set('keyword', String(params.keyword));

  const res = await fetch(`${apiBase}/api/extension/lookup?${qs.toString()}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const json = await res.json().catch(() => ({ ok: false }));
  if (!res.ok) {
    return { ok: false, status: res.status, error: json.error || `HTTP ${res.status}` };
  }
  return json;
}

function extractListingsFromHtml(html, counts) {
  const regex = /href="[^"]*?\/listing\/(\d+)\/[^"]*?"/g;
  const foundOnPage = new Set();
  let match;
  while ((match = regex.exec(html)) !== null) {
    foundOnPage.add(match[1]);
  }
  foundOnPage.forEach((id) => {
    counts[id] = (counts[id] || 0) + 1;
  });
  return foundOnPage.size;
}

async function handleSalesAnalysis(baseSalesUrl, shopName, shopId) {
  if (!baseSalesUrl || !shopName) {
    throw new Error('Satış geçmişi URL bulunamadı veya mağaza satışları gizli.');
  }
  let parsedUrl;
  try {
    parsedUrl = new URL(baseSalesUrl);
    if (!parsedUrl.hostname.endsWith('etsy.com')) {
      throw new Error('Geçersiz Etsy URL');
    }
  } catch {
    throw new Error('Geçersiz satış URL');
  }

  const listingCounts = {};
  let page = 1;
  let dynamicMaxPage = 1;

  await chrome.storage.local.set({
    salesAnalysisState: { running: true, shopName, page: 1, maxPage: 1, found: 0 },
  });

  while (page <= 250) {
    try {
      const pageUrl = `${parsedUrl.origin}${parsedUrl.pathname}?ref=pagination&page=${page}`;
      const pageRes = await fetch(pageUrl, { credentials: 'include' });
      if (!pageRes.ok) break;

      const html = await pageRes.text();
      const newCount = extractListingsFromHtml(html, listingCounts);
      if (newCount === 0 && page > 1) break;

      const pageMatches = [...html.matchAll(/data-page="(\d+)"/g)];
      const linkPageMatches = [...html.matchAll(/page=(\d+)/g)];
      const allPageNums = [...pageMatches, ...linkPageMatches]
        .map((m) => parseInt(m[1], 10))
        .filter((n) => !Number.isNaN(n));
      if (allPageNums.length > 0) {
        const foundMax = Math.max(...allPageNums);
        if (foundMax > dynamicMaxPage) dynamicMaxPage = Math.min(250, foundMax);
      }

      await chrome.storage.local.set({
        salesAnalysisState: {
          running: true,
          shopName,
          page,
          maxPage: dynamicMaxPage,
          found: Object.keys(listingCounts).length,
        },
      });

      if (page >= dynamicMaxPage && page > 1) break;
    } catch {
      break;
    }
    page += 1;
    await new Promise((resolve) => setTimeout(resolve, 550));
  }

  const sortedResults = Object.keys(listingCounts)
    .map((id) => ({ listingId: id, salesCount: listingCounts[id] }))
    .sort((a, b) => b.salesCount - a.salesCount);

  await chrome.storage.local.set({
    salesAnalysisState: {
      running: false,
      shopName,
      page,
      maxPage: dynamicMaxPage,
      found: sortedResults.length,
      results: sortedResults.slice(0, 100),
      completedAt: Date.now(),
    },
  });

  await syncToBackend({
    type: 'sales_analysis',
    shopName,
    shopId: shopId || null,
    data: sortedResults.slice(0, 300),
    scrapedAt: Date.now(),
  }).catch(() => {});

  return sortedResults;
}
