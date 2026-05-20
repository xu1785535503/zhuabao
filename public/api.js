function getApiBase() {
  const cfg = window.ZHUABAO_CONFIG?.apiBase;
  if (cfg && String(cfg).trim()) {
    return String(cfg).trim().replace(/\/$/, '');
  }
  return window.location.origin;
}

function apiUrl(path) {
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBase()}${p}`;
}
