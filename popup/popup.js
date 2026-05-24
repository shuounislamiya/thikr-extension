/**
 * Popup - ذِكر
 * إعدادات بسيطة للتحكم بالتذكير
 */
(async function () {
  'use strict';

  const toggleEnabled = document.getElementById('toggle-enabled');
  const intervalSelect = document.getElementById('interval');
  const intervalDesc = document.getElementById('interval-desc');
  const positionSelect = document.getElementById('position');
  const btnShowNow = document.getElementById('btn-show-now');
  const statusEl = document.getElementById('status');

  // تحميل الإعدادات
  const settings = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });

  toggleEnabled.checked = settings.enabled;
  intervalSelect.value = String(settings.interval);
  positionSelect.value = settings.position;
  updateIntervalDesc();

  // تفعيل/تعطيل
  toggleEnabled.addEventListener('change', async () => {
    settings.enabled = toggleEnabled.checked;
    await saveSettings();
    showStatus(settings.enabled ? 'تم التفعيل' : 'تم التعطيل');
  });

  // تغيير الفترة
  intervalSelect.addEventListener('change', async () => {
    settings.interval = parseInt(intervalSelect.value);
    updateIntervalDesc();
    await saveSettings();
    showStatus('تم حفظ الإعدادات');
  });

  // تغيير الموقع
  positionSelect.addEventListener('change', async () => {
    settings.position = positionSelect.value;
    await saveSettings();
    showStatus('تم حفظ الإعدادات');
  });

  // أظهر ذكراً الآن
  btnShowNow.addEventListener('click', async () => {
    btnShowNow.disabled = true;
    btnShowNow.textContent = 'جارٍ العرض...';
    await chrome.runtime.sendMessage({ type: 'SHOW_NOW' });
    showStatus('تم عرض الذكر');
    setTimeout(() => {
      btnShowNow.disabled = false;
      btnShowNow.textContent = 'أظهر ذكراً الآن';
    }, 1500);
  });

  async function saveSettings() {
    await chrome.runtime.sendMessage({ type: 'SAVE_SETTINGS', settings });
  }

  function updateIntervalDesc() {
    const val = parseInt(intervalSelect.value);
    const labels = {
      10: 'كل 10 دقائق',
      15: 'كل 15 دقيقة',
      20: 'كل 20 دقيقة',
      30: 'كل 30 دقيقة',
      60: 'كل 60 دقيقة',
      90: 'كل 90 دقيقة'
    };
    intervalDesc.textContent = labels[val] || '';
  }

  function showStatus(msg) {
    statusEl.textContent = msg;
    statusEl.style.opacity = '1';
    setTimeout(() => {
      statusEl.style.opacity = '0';
    }, 2000);
  }
})();
