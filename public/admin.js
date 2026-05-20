const listEl = document.getElementById('list');
const statsEl = document.getElementById('stats');
const refreshBtn = document.getElementById('refreshBtn');

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleString('zh-CN');
  } catch {
    return iso;
  }
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function locationSummary(loc) {
  if (!loc || loc.latitude == null) return '';
  if (loc.address) {
    const short = String(loc.address).slice(0, 24);
    return short.length < loc.address.length ? `${short}…` : short;
  }
  return `${Number(loc.latitude).toFixed(4)}, ${Number(loc.longitude).toFixed(4)}`;
}

function renderLocation(loc) {
  if (!loc || loc.latitude == null) {
    return '<div class="location-box"><p class="loc-missing">本条记录未包含 GPS 定位（可能未授权定位，或仅为第 2+ 批媒体上传）。</p></div>';
  }

  const lat = Number(loc.latitude);
  const lng = Number(loc.longitude);
  const mapUrl = `https://uri.amap.com/marker?position=${lng},${lat}&name=定位点`;
  const coordUrl = `https://www.google.com/maps?q=${lat},${lng}`;

  const parts = [];
  if (loc.address) {
    parts.push(`<p class="loc-address">${escapeHtml(loc.address)}</p>`);
  }
  const meta = [loc.province, loc.city, loc.district, loc.country].filter(Boolean);
  if (meta.length) {
    parts.push(`<p class="loc-meta">${escapeHtml(meta.join(' · '))}</p>`);
  }
  if (!loc.address && meta.length === 0) {
    parts.push('<p class="loc-meta">无文字地址（旧版 App 仅上传坐标）。可点击下方地图查看。</p>');
  }

  parts.push(
    `<p class="loc-coord">经纬度：<code>${lat.toFixed(6)}, ${lng.toFixed(6)}</code></p>`
  );
  if (loc.accuracy != null) {
    parts.push(`<p class="loc-meta">精度约 ${Math.round(loc.accuracy)} 米</p>`);
  }
  if (loc.addressError) {
    parts.push(`<p class="loc-warn">地址解析：${escapeHtml(loc.addressError)}</p>`);
  }
  parts.push(
    `<p class="loc-links"><a href="${mapUrl}" target="_blank" rel="noopener">高德地图</a> · <a href="${coordUrl}" target="_blank" rel="noopener">Google 地图</a></p>`
  );

  return `<div class="location-box"><h3 class="loc-title">📍 定位信息</h3>${parts.join('')}</div>`;
}

function renderContacts(contacts, count) {
  if (!count && (!contacts || !contacts.length)) return '';
  const list = (contacts || []).slice(0, 8);
  const rows = list
    .map(
      (c) =>
        `<li>${escapeHtml(c.name || '-')} <span class="loc-meta">${escapeHtml(c.phone || '')}</span></li>`
    )
    .join('');
  const more =
    count > list.length
      ? `<li class="loc-meta">… 另有 ${count - list.length} 条，见下方完整 JSON</li>`
      : '';
  return `<div class="contacts-box"><h3 class="loc-title">联系人（${count} 条，预览）</h3><ul class="contact-preview">${rows}${more}</ul></div>`;
}

function renderPhotos(files) {
  if (!files?.length) return '';
  const imgs = files
    .map((f) => {
      const url = apiUrl(`/api/files/${encodeURIComponent(f.savedName)}`);
      return `<a href="${url}" target="_blank" rel="noopener"><img src="${url}" alt="${escapeHtml(f.originalName)}" loading="lazy" /></a>`;
    })
    .join('');
  return `<div class="photo-gallery">${imgs}</div>`;
}

function renderItem(item) {
  const ip = item.server?.ip || '-';
  const fileCount = (item.files || []).length;
  const photoCount =
    item.client?.mediaCount ?? item.client?.photoCount ?? fileCount;
  const contactCount = item.client?.contactCount;
  const loc = item.client?.location;
  const locText = locationSummary(loc);
  const device = item.client?.deviceType || '';
  const source = item.client?.source || '';

  const div = document.createElement('article');
  div.className = 'submission-item';
  div.innerHTML = `
    <div class="submission-head" data-toggle>
      <div>
        <span class="tag">${escapeHtml(item.id)}</span>
        <span class="tag">${escapeHtml(formatTime(item.receivedAt))}</span>
        <span class="tag">${photoCount} 个媒体</span>
        ${contactCount != null ? `<span class="tag">${contactCount} 联系人</span>` : ''}
        ${locText ? `<span class="tag tag-loc">${escapeHtml(locText)}</span>` : ''}
        ${device ? `<span class="tag">${escapeHtml(device)}</span>` : ''}
        ${source ? `<span class="tag">${escapeHtml(source)}</span>` : ''}
        <span class="tag">IP: ${escapeHtml(ip)}</span>
      </div>
      <button type="button" class="btn danger" data-delete>删除</button>
    </div>
    <div class="submission-body">
      ${renderLocation(loc)}
      ${renderContacts(item.client?.contacts, contactCount)}
      ${renderPhotos(item.files)}
      <details class="json-details">
        <summary>完整 JSON</summary>
        <pre>${escapeHtml(JSON.stringify(item, null, 2))}</pre>
      </details>
    </div>
  `;

  div.querySelector('[data-toggle]').addEventListener('click', (e) => {
    if (e.target.closest('[data-delete]')) return;
    div.classList.toggle('open');
  });

  div.querySelector('[data-delete]').addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!confirm('确定删除这条记录？')) return;
    const res = await fetch(apiUrl(`/api/submissions/${encodeURIComponent(item.id)}`), {
      method: 'DELETE',
    });
    if (res.ok) load();
    else alert('删除失败');
  });

  return div;
}

async function load() {
  listEl.innerHTML = '<p class="empty">加载中…</p>';
  try {
    const res = await fetch(apiUrl('/api/submissions'));
    if (res.status === 401) {
      listEl.innerHTML = '<p class="empty">未授权，请刷新页面并输入管理员密码。</p>';
      return;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    statsEl.textContent = `共 ${data.length} 条记录`;

    if (!data.length) {
      listEl.innerHTML = '<p class="empty">暂无数据。请先在用户页面提交。</p>';
      return;
    }

    listEl.innerHTML = '';
    data.forEach((item) => listEl.appendChild(renderItem(item)));
  } catch (e) {
    listEl.innerHTML = `<p class="empty">加载失败：${escapeHtml(e.message)}</p>`;
  }
}

refreshBtn.addEventListener('click', load);
load();
