/**
 * Content Script - ذِكر
 * يعرض نافذة overlay بالذكر داخل الصفحة مع صوت تنبيه لطيف
 * خط IBM Plex Sans Arabic
 */
(function () {
  'use strict';

  const OVERLAY_ID = 'thikr-overlay';
  const FONT_URL = chrome.runtime.getURL('fonts/IBMPlexSansArabic-Regular.woff2');
  let autoHideTimer = null;

  function showThikr(thikr, position) {
    hideThikr();

    const text = typeof thikr === 'string' ? thikr : thikr.text;
    const container = document.createElement('div');
    container.id = OVERLAY_ID;

    const isRight = position !== 'left';

    container.style.cssText = `
      all: initial !important;
      position: fixed !important;
      bottom: 24px !important;
      ${isRight ? 'right: 24px' : 'left: 24px'} !important;
      z-index: 2147483647 !important;
      width: 360px !important;
      direction: rtl !important;
      opacity: 0 !important;
      transform: translateY(20px) !important;
      transition: opacity 0.4s ease, transform 0.4s ease !important;
      pointer-events: auto !important;
    `;

    const shadow = container.attachShadow({ mode: 'closed' });

    shadow.innerHTML = `
      <style>
        @font-face {
          font-family: 'IBM Plex Sans Arabic';
          src: url('${FONT_URL}') format('woff2');
          font-weight: 400;
          font-style: normal;
          font-display: swap;
        }
        :host {
          all: initial;
        }
        * {
          font-family: 'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, Arial, sans-serif;
        }
        .thikr-card {
          background: linear-gradient(135deg, #1a3a7a 0%, #2952a3 50%, #1a3a7a 100%);
          border-radius: 16px;
          box-shadow: 0 8px 32px rgba(26,58,122,0.4), 0 2px 8px rgba(0,0,0,0.2);
          padding: 28px 24px;
          direction: rtl;
          text-align: center;
          position: relative;
          overflow: hidden;
        }
        .thikr-card::before {
          content: '';
          position: absolute;
          top: -50%;
          right: -50%;
          width: 100%;
          height: 100%;
          background: radial-gradient(circle, rgba(255,255,255,0.06) 0%, transparent 60%);
          pointer-events: none;
        }
        .thikr-close {
          position: absolute;
          top: 10px;
          left: 10px;
          width: 26px;
          height: 26px;
          border: none;
          background: rgba(255,255,255,0.15);
          border-radius: 50%;
          cursor: pointer;
          font-size: 15px;
          color: rgba(255,255,255,0.7);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.2s;
          line-height: 1;
        }
        .thikr-close:hover {
          background: rgba(255,255,255,0.25);
          color: #fff;
        }
        .thikr-header {
          font-size: 13px;
          color: rgba(255,255,255,0.7);
          font-weight: 600;
          margin-bottom: 16px;
        }
        .thikr-icon {
          font-size: 22px;
          margin-bottom: 6px;
          display: block;
          opacity: 0.9;
        }
        .thikr-text {
          font-size: 19px;
          line-height: 2;
          color: #ffffff;
          font-weight: 400;
          padding: 0 4px;
        }
        .thikr-progress {
          position: absolute;
          bottom: 0;
          left: 0;
          height: 3px;
          background: linear-gradient(90deg, rgba(255,255,255,0.5), rgba(200,220,255,0.8));
          border-radius: 0 0 16px 16px;
          animation: thikr-countdown 15s linear forwards;
        }
        @keyframes thikr-countdown {
          from { width: 100%; }
          to { width: 0%; }
        }
      </style>
      <div class="thikr-card">
        <button class="thikr-close" title="\u0625\u063a\u0644\u0627\u0642">\u00D7</button>
        <span class="thikr-icon">\u262A</span>
        <div class="thikr-header">\u0644\u0627 \u062a\u0646\u0633\u064e \u0630\u0643\u0631 \u0627\u0644\u0644\u0647</div>
        <div class="thikr-text">${escapeHTML(text)}</div>
        <div class="thikr-progress"></div>
      </div>
    `;

    shadow.querySelector('.thikr-close').addEventListener('click', hideThikr);
    document.body.appendChild(container);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        container.style.opacity = '1';
        container.style.transform = 'translateY(0)';
      });
    });

    autoHideTimer = setTimeout(() => {
      fadeOutAndRemove(container);
    }, 15000);
  }

  function hideThikr() {
    if (autoHideTimer) {
      clearTimeout(autoHideTimer);
      autoHideTimer = null;
    }
    const existing = document.getElementById(OVERLAY_ID);
    if (existing) {
      fadeOutAndRemove(existing);
    }
  }

  function fadeOutAndRemove(el) {
    if (!el || !el.parentNode) return;
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    setTimeout(() => {
      if (el.parentNode) el.remove();
    }, 400);
  }

  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === 'SHOW_THIKR') {
      showThikr(msg.thikr, msg.position);
      sendResponse({ ok: true });
    }
    return true;
  });
})();
