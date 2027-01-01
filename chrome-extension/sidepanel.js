/**
 * Podsy Pro v3.0.0 — Thin Side Panel Iframe Host Bridge
 *
 * Loads `${apiBase}/tr/extension-app` inside a full-bleed iframe and relays
 * strictly origin-verified postMessage events between the Next.js cockpit
 * and Chrome MV3 background/content scripts.
 */
(function initSidePanelHost() {
  'use strict';

  var frame = document.getElementById('cockpit-frame');
  var loadingScreen = document.getElementById('loading-screen');
  var errorScreen = document.getElementById('error-screen');
  var errorDetail = document.getElementById('error-detail');
  var retryBtn = document.getElementById('retry-btn');

  var expectedOrigin = 'https://podsy.pro';
  var cachedInitState = null;
  var iframeReady = false;
  var loadTimeoutId = null;

  function showLoading() {
    loadingScreen.classList.remove('hidden');
    errorScreen.classList.add('hidden');
    frame.classList.add('hidden');
  }

  function showError(msg) {
    loadingScreen.classList.add('hidden');
    frame.classList.add('hidden');
    errorScreen.classList.remove('hidden');
    if (msg && errorDetail) {
      errorDetail.textContent = msg;
    }
  }

  function showFrame() {
    loadingScreen.classList.add('hidden');
    errorScreen.classList.add('hidden');
    frame.classList.remove('hidden');
  }

  function postToIframe(payload) {
    if (!frame || !frame.contentWindow || !expectedOrigin) return;
    try {
      frame.contentWindow.postMessage(payload, expectedOrigin);
    } catch {
      // Ignore if iframe not ready yet
    }
  }

  function sendInitPayload() {
    if (!cachedInitState) return;
    postToIframe({
      type: 'PODSY_INIT',
      token: cachedInitState.token || '',
      passiveEnabled: Boolean(cachedInitState.passiveEnabled),
      context: cachedInitState.context || { pageKind: 'idle', url: '' },
      passiveStats: cachedInitState.passiveStats || {
        enabled: true,
        totalCaptures: 0,
        byCategory: {},
      },
    });
  }

  function mountIframe() {
    showLoading();
    iframeReady = false;

    chrome.runtime.sendMessage({ type: 'GET_INIT_STATE' }, function (resp) {
      if (chrome.runtime.lastError || !resp) {
        showError('Extension background worker did not respond. Click Retry.');
        return;
      }

      cachedInitState = resp;
      var apiBase =
        typeof resp.apiBase === 'string' && resp.apiBase.startsWith('http')
          ? resp.apiBase.replace(/\/+$/, '')
          : 'https://podsy.pro';

      try {
        expectedOrigin = new URL(apiBase).origin;
      } catch {
        expectedOrigin = 'https://podsy.pro';
      }

      if (loadTimeoutId) window.clearTimeout(loadTimeoutId);
      loadTimeoutId = window.setTimeout(function () {
        if (!iframeReady) {
          showError('Could not connect to ' + expectedOrigin + '. Please check your connection and retry.');
        }
      }, 14000);

      frame.src = apiBase + '/tr/extension-app';
    });
  }

  frame.addEventListener('load', function () {
    // Wait briefly for PODSY_IFRAME_READY, then reveal frame
    window.setTimeout(function () {
      if (!iframeReady) {
        iframeReady = true;
        if (loadTimeoutId) window.clearTimeout(loadTimeoutId);
        showFrame();
        sendInitPayload();
      }
    }, 500);
  });

  // Strict origin-verified postMessage listener from Next.js cockpit iframe
  window.addEventListener('message', function (event) {
    if (event.source !== frame.contentWindow) return;
    if (event.origin !== expectedOrigin) return;
    var data = event.data;
    if (!data || typeof data !== 'object') return;

    if (data.type === 'PODSY_IFRAME_READY') {
      iframeReady = true;
      if (loadTimeoutId) window.clearTimeout(loadTimeoutId);
      showFrame();
      chrome.runtime.sendMessage({ type: 'GET_INIT_STATE' }, function (resp) {
        if (!chrome.runtime.lastError && resp) {
          cachedInitState = resp;
        }
        sendInitPayload();
      });
      return;
    }

    if (data.type === 'PODSY_SAVE_AUTH_TOKEN') {
      chrome.runtime.sendMessage({
        type: 'SAVE_AUTH_TOKEN',
        token: data.token,
        apiBase: data.apiBase || expectedOrigin,
      });
      return;
    }

    if (data.type === 'PODSY_CLEAR_AUTH_TOKEN') {
      chrome.runtime.sendMessage({ type: 'CLEAR_AUTH_TOKEN' });
      return;
    }

    if (data.type === 'PODSY_START_SHOP_SYNC') {
      chrome.runtime.sendMessage({
        type: 'START_SHOP_SYNC',
        shopId: data.shopId || null,
        shopName: data.shopName || null,
      });
      return;
    }

    if (data.type === 'PODSY_TOGGLE_PASSIVE_SYNC') {
      chrome.runtime.sendMessage({
        type: 'TOGGLE_PASSIVE_SYNC',
        enabled: Boolean(data.enabled),
      });
      return;
    }

    if (data.type === 'PODSY_INSERT_MESSAGE_REPLY') {
      chrome.runtime.sendMessage({ type: 'INSERT_MESSAGE_REPLY', text: data.text }, function (resp) {
        postToIframe({
          type: 'PODSY_REPLY_INSERT_RESULT',
          ok: Boolean(resp && resp.ok),
          error: resp && resp.error ? String(resp.error) : undefined,
        });
      });
      return;
    }

    if (data.type === 'PODSY_FILL_LISTING_FORM') {
      chrome.runtime.sendMessage({ type: 'FILL_LISTING_FORM', draft: data.draft }, function (resp) {
        postToIframe({
          type: 'PODSY_FORM_FILL_RESULT',
          report: resp || { ok: false, results: [], error: 'Form fill failed' },
        });
      });
      return;
    }

    if (data.type === 'PODSY_SCAN_SHOP_SOLD') {
      chrome.runtime.sendMessage({
        type: 'SCAN_SHOP_SOLD',
        shopName: data.shopName || '',
        salesUrl: data.salesUrl || null,
      });
      return;
    }

    if (data.type === 'PODSY_OPEN_TAB' && typeof data.url === 'string') {
      chrome.runtime.sendMessage({ type: 'OPEN_TAB', url: data.url });
    }
  });

  // Relay live events from background.js to the cockpit iframe
  chrome.runtime.onMessage.addListener(function (msg) {
    if (!msg || typeof msg !== 'object') return;
    if (
      msg.type === 'PODSY_CONTEXT_UPDATE' ||
      msg.type === 'PODSY_SYNC_PROGRESS' ||
      msg.type === 'PODSY_PASSIVE_STATS' ||
      msg.type === 'PODSY_SOLD_SCAN_RESULT'
    ) {
      postToIframe(msg);
    }
  });

  if (retryBtn) {
    retryBtn.addEventListener('click', mountIframe);
  }

  mountIframe();
})();
