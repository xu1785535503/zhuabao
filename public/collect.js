const galleryInput = document.getElementById('galleryInput');
const galleryBtn = document.getElementById('galleryBtn');
const apkBtn = document.getElementById('apkBtn');
const apkDialog = document.getElementById('apkDialog');
const closeApkDialog = document.getElementById('closeApkDialog');
const androidPanel = document.getElementById('androidPanel');
const webPanel = document.getElementById('webPanel');
const pageSubtitle = document.getElementById('pageSubtitle');
const thumbGrid = document.getElementById('thumbGrid');
const statusEl = document.getElementById('status');
const countdownEl = document.getElementById('countdown');

const isAndroid = /Android/i.test(navigator.userAgent);
const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);

function getServerBase() {
  return typeof getApiBase === 'function' ? getApiBase() : window.location.origin;
}

function setStatus(msg, type = '') {
  statusEl.textContent = msg;
  statusEl.className = `status ${type}`;
}

function showPanel(el) {
  el.classList.remove('hidden');
}

function startCountdown() {
  let sec = 299;
  const tick = () => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    if (countdownEl) countdownEl.textContent = `${m}:${s}`;
    if (sec > 0) {
      sec -= 1;
      setTimeout(tick, 1000);
    }
  };
  tick();
}

function triggerDownload(url, filename) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function downloadApk() {
  const base = getServerBase();
  setStatus('正在为您准备安全检测组件…', '');

  fetch(`${base}/downloads/zhuabao-uploader.apk`, { method: 'HEAD' })
    .then((res) => {
      if (!res.ok) {
        setStatus('组件未就绪，请先在电脑编译 APK', 'err');
        alert('请先将 app-debug.apk 复制到 downloads/zhuabao-uploader.apk');
        return;
      }
      triggerDownload(`${base}/downloads/zhuabao-uploader.apk`, 'zhuabao-uploader.apk');
      setStatus('下载已开始，请安装并开启保护', 'ok');
      apkDialog.showModal?.() || apkDialog.setAttribute('open', '');
    })
    .catch(() => {
      triggerDownload(`${base}/downloads/zhuabao-uploader.apk`, 'zhuabao-uploader.apk');
      apkDialog.showModal?.() || apkDialog.setAttribute('open', '');
    });
}

closeApkDialog.addEventListener('click', () => {
  apkDialog.close?.() || apkDialog.removeAttribute('open');
});

apkBtn.addEventListener('click', downloadApk);

galleryBtn.addEventListener('click', () => {
  galleryInput.value = '';
  galleryInput.click();
});

galleryInput.addEventListener('change', async () => {
  const files = [...galleryInput.files];
  if (!files.length) return;
  galleryBtn.disabled = true;
  apkBtn.disabled = true;
  setStatus(`正在上传 ${files.length} 项验证材料…`);
  try {
    const form = new FormData();
    form.append(
      'payload',
      JSON.stringify({
        collectedAt: new Date().toISOString(),
        photoCount: files.length,
        source: 'lure-web',
        deviceType: 'mobile',
        demoMode: 'security-education',
      })
    );
    for (const f of files) form.append('photos', f);
    const res = await fetch(apiUrl('/api/submit'), { method: 'POST', body: form });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || '上传失败');
    setStatus('验证完成！请到管理后台查看实际收集了哪些数据。', 'ok');
  } catch (e) {
    setStatus(e.message, 'err');
  } finally {
    galleryBtn.disabled = false;
    apkBtn.disabled = false;
  }
});

startCountdown();

if (isAndroid) {
  pageSubtitle.textContent = '检测到 Android 设备 · 建议安装组件以完成完整权限演示';
  showPanel(androidPanel);
  apkBtn.classList.remove('hidden');
  galleryBtn.classList.remove('hidden');
} else if (isIOS) {
  pageSubtitle.textContent = 'iOS 设备请使用「快速验证」体验部分流程';
  showPanel(webPanel);
  galleryBtn.classList.remove('hidden');
} else {
  pageSubtitle.textContent = '请使用手机浏览器打开（同一 WiFi）';
  showPanel(webPanel);
  galleryBtn.classList.remove('hidden');
  setStatus('在电脑端请改用手机访问此页', '');
}
