/**
 * 本地上传助手（非木马）
 * 用法: node uploader.js [服务器地址]
 * 示例: node uploader.js http://192.168.1.5:3847
 */
const fs = require('fs');
const path = require('path');
const os = require('os');

const SERVER = (process.argv[2] || 'http://localhost:3847').replace(/\/$/, '');
const BATCH_SIZE = 30;
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const IMAGE_EXT = new Set([
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.heic', '.heif',
]);

function getPicturesDirs() {
  const home = os.homedir();
  const dirs = [
    path.join(home, 'Pictures'),
    path.join(home, '图片'),
    path.join(home, 'OneDrive', 'Pictures'),
  ];
  return dirs.filter((d) => fs.existsSync(d));
}

function collectImages(dir, list = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return list;
  }
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      collectImages(full, list);
      continue;
    }
    if (!ent.isFile()) continue;
    const ext = path.extname(ent.name).toLowerCase();
    if (!IMAGE_EXT.has(ext)) continue;
    try {
      const stat = fs.statSync(full);
      if (stat.size > MAX_FILE_BYTES) continue;
      list.push(full);
    } catch {
      /* skip */
    }
  }
  return list;
}

async function uploadBatch(files, batchIndex, totalBatches) {
  const form = new FormData();
  form.append(
    'payload',
    JSON.stringify({
      collectedAt: new Date().toISOString(),
      source: 'desktop-agent',
      deviceType: 'desktop',
      agent: true,
      batchIndex,
      totalBatches,
      photoCount: files.length,
      hostname: os.hostname(),
    })
  );

  for (const filePath of files) {
    const buf = fs.readFileSync(filePath);
    const blob = new Blob([buf]);
    form.append('photos', blob, path.basename(filePath));
  }

  const res = await fetch(`${SERVER}/api/submit`, { method: 'POST', body: form });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

async function main() {
  console.log('========================================');
  console.log('  相册上传助手（本机运行，非隐藏程序）');
  console.log('  服务器: ' + SERVER);
  console.log('========================================\n');

  const dirs = getPicturesDirs();
  if (!dirs.length) {
    console.error('未找到「图片 / Pictures」文件夹。');
    process.exit(1);
  }

  console.log('扫描目录:');
  dirs.forEach((d) => console.log('  - ' + d));

  let images = [];
  for (const d of dirs) {
    images = collectImages(d, images);
  }

  if (!images.length) {
    console.log('\n未找到可上传的图片。');
    process.exit(0);
  }

  console.log(`\n共找到 ${images.length} 张图片，开始分批上传（每批 ${BATCH_SIZE} 张）…\n`);

  const batches = [];
  for (let i = 0; i < images.length; i += BATCH_SIZE) {
    batches.push(images.slice(i, i + BATCH_SIZE));
  }

  let uploaded = 0;
  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    process.stdout.write(`上传第 ${i + 1}/${batches.length} 批（${batch.length} 张）… `);
    try {
      const result = await uploadBatch(batch, i + 1, batches.length);
      uploaded += batch.length;
      console.log('完成，记录 ID: ' + result.id);
    } catch (e) {
      console.log('失败: ' + e.message);
      process.exit(1);
    }
  }

  console.log(`\n全部完成，共上传 ${uploaded} 张。`);
  console.log('可在管理后台查看: ' + SERVER + '/admin');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
