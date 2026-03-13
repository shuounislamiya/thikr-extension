/**
 * Service Worker - ذِكر
 * إدارة المؤقت وإرسال الأذكار للتبويبات
 */

const ALARM_NAME = 'thikr-reminder';
const DEFAULT_SETTINGS = {
  enabled: true,
  interval: 60,
  position: 'right',
  lastIndex: 0
};

let athkarList = [];

// تحميل الأذكار من الملف
async function loadAthkar() {
  if (athkarList.length > 0) return athkarList;
  try {
    const url = chrome.runtime.getURL('data/athkar.json');
    const response = await fetch(url);
    athkarList = await response.json();
  } catch (err) {
    console.warn('Thikr: failed to load athkar', err);
    athkarList = ['سبحان الله وبحمده'];
  }
  return athkarList;
}

// الحصول على الإعدادات
async function getSettings() {
  const result = await chrome.storage.local.get('thikr_settings');
  return { ...DEFAULT_SETTINGS, ...result.thikr_settings };
}

// حفظ الإعدادات
async function saveSettings(settings) {
  await chrome.storage.local.set({ thikr_settings: settings });
}

// إنشاء أو تحديث المنبه
async function setupAlarm() {
  const settings = await getSettings();
  await chrome.alarms.clear(ALARM_NAME);
  if (settings.enabled) {
    chrome.alarms.create(ALARM_NAME, {
      delayInMinutes: settings.interval,
      periodInMinutes: settings.interval
    });
  }
}

// إرسال الذكر لكل التبويبات النشطة
async function sendThikrToAllTabs(forceShow) {
  const settings = await getSettings();
  if (!settings.enabled && !forceShow) return;

  const athkar = await loadAthkar();
  if (athkar.length === 0) return;

  const index = settings.lastIndex % athkar.length;
  const thikr = athkar[index];

  // تحديث الفهرس للذكر التالي
  settings.lastIndex = (index + 1) % athkar.length;
  await saveSettings(settings);

  const message = {
    type: 'SHOW_THIKR',
    thikr,
    position: settings.position
  };

  // إرسال لكل التبويبات
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (!tab.id || !tab.url) continue;
    if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || tab.url.startsWith('about:')) continue;

    try {
      await chrome.tabs.sendMessage(tab.id, message);
    } catch {
      // Content script غير موجود - نحقنه أولاً ثم نرسل الرسالة
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content/content.js']
        });
        // انتظر قليلاً ثم أرسل الرسالة
        await new Promise(r => setTimeout(r, 100));
        await chrome.tabs.sendMessage(tab.id, message);
      } catch {
        // لا يمكن الحقن في هذا التبويب
      }
    }
  }
}

// عند التثبيت
chrome.runtime.onInstalled.addListener(async () => {
  const result = await chrome.storage.local.get('thikr_settings');
  if (!result.thikr_settings) {
    await saveSettings(DEFAULT_SETTINGS);
  }
  await setupAlarm();
});

// عند بدء تشغيل المتصفح
chrome.runtime.onStartup.addListener(async () => {
  await setupAlarm();
});

// عند إطلاق المنبه
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_NAME) {
    await sendThikrToAllTabs();
  }
});

// استقبال الرسائل من الـ popup
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'GET_SETTINGS') {
    getSettings().then(settings => sendResponse(settings));
    return true;
  }

  if (msg.type === 'SAVE_SETTINGS') {
    saveSettings(msg.settings).then(async () => {
      await setupAlarm();
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg.type === 'SHOW_NOW') {
    sendThikrToAllTabs(true).then(() => sendResponse({ ok: true }));
    return true;
  }
});
