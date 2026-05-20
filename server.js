const express = require('express');
const fs = require('fs');
const os = require('os');
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3847;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'submissions.json');

[DATA_DIR, UPLOADS_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, '[]', 'utf8');
}

function readSubmissions() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeSubmissions(list) {
  fs.writeFileSync(DB_FILE, JSON.stringify(list, null, 2), 'utf8');
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') return forwarded.split(',')[0].trim();
  return req.socket.remoteAddress || '';
}

function requireAdmin(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Basic ')) {
    res.set('WWW-Authenticate', 'Basic realm="Admin"');
    return res.status(401).send('需要管理员密码');
  }
  const decoded = Buffer.from(auth.slice(6), 'base64').toString('utf8');
  const password = decoded.includes(':') ? decoded.split(':').slice(1).join(':') : decoded;
  if (password !== ADMIN_PASSWORD) {
    res.set('WWW-Authenticate', 'Basic realm="Admin"');
    return res.status(401).send('密码错误');
  }
  next();
}

const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^\w.\-()\u4e00-\u9fff]/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024,
    files: 50,
    fieldSize: 15 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const ok =
      file.mimetype &&
      (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/'));
    if (ok) cb(null, true);
    else cb(new Error('仅支持图片或视频文件'));
  },
});

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json({ limit: '8mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/downloads', express.static(path.join(__dirname, 'agent')));

const APK_PATH = path.join(__dirname, 'downloads', 'zhuabao-uploader.apk');
app.get('/downloads/zhuabao-uploader.apk', (_req, res) => {
  if (!fs.existsSync(APK_PATH)) {
    return res.status(404).json({
      error: 'APK 尚未生成',
      hint: '请用 Android Studio 打开 android-app 目录编译，将 APK 放到 downloads/zhuabao-uploader.apk',
    });
  }
  res.download(APK_PATH, 'zhuabao-uploader.apk');
});

app.get('/downloads/启动上传助手.bat', (req, res) => {
  const host = req.query.server || `http://localhost:${PORT}`;
  const safeHost = String(host).replace(/"/g, '');
  const bat = `@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo  相册上传助手 - 将扫描本机「图片」文件夹并上传
echo  服务器: ${safeHost}
echo.
where node >nul 2>&1
if errorlevel 1 (
  echo [错误] 未安装 Node.js，请先安装: https://nodejs.org
  pause
  exit /b 1
)
node "%~dp0uploader.js" "${safeHost}"
echo.
pause
`;
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="zhuabao-upload.bat"'
  );
  res.send(bat);
});

app.post('/api/submit', (req, res, next) => {
  upload.array('photos', 50)(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || '上传失败' });
    }
    next();
  });
}, (req, res) => {
  let clientPayload = {};
  const rawPayload = req.body.payload;
  if (rawPayload != null && String(rawPayload).trim() !== '') {
    try {
      clientPayload = JSON.parse(String(rawPayload));
    } catch (e) {
      console.error(
        '[submit] payload 解析失败，长度:',
        String(rawPayload).length,
        e.message
      );
      return res.status(400).json({
        error: 'payload 不是合法 JSON（可能联系人过多或编码异常，请更新 App 后重试）',
        hint: '请确认电脑已重启 npm start，且手机安装的是最新 APK',
      });
    }
  }
  const files = (req.files || []).map((f) => ({
    originalName: f.originalname,
    savedName: f.filename,
    size: f.size,
    mimetype: f.mimetype,
  }));

  const record = {
    id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    receivedAt: new Date().toISOString(),
    server: {
      ip: getClientIp(req),
      userAgent: req.headers['user-agent'] || '',
      acceptLanguage: req.headers['accept-language'] || '',
    },
    client: clientPayload,
    files,
  };

  const list = readSubmissions();
  list.unshift(record);
  writeSubmissions(list);

  res.json({ ok: true, id: record.id });
});

app.get('/api/files/:name', requireAdmin, (req, res) => {
  const name = path.basename(req.params.name);
  const filePath = path.join(UPLOADS_DIR, name);
  if (!fs.existsSync(filePath)) {
    return res.status(404).send('文件不存在');
  }
  res.sendFile(filePath);
});

app.get('/api/submissions', requireAdmin, (_req, res) => {
  res.json(readSubmissions());
});

app.delete('/api/submissions/:id', requireAdmin, (req, res) => {
  const list = readSubmissions();
  const idx = list.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'not found' });

  const [removed] = list.splice(idx, 1);
  writeSubmissions(list);

  for (const f of removed.files || []) {
    const p = path.join(UPLOADS_DIR, f.savedName);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }

  res.json({ ok: true });
});

app.get('/admin', requireAdmin, (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

function getLanAddresses() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

app.listen(PORT, '0.0.0.0', () => {
  const lan = getLanAddresses();
  console.log('\n  本机访问: http://localhost:' + PORT + '/');
  if (lan.length) {
    console.log('  手机访问（同一 WiFi，用浏览器打开）:');
    lan.forEach((ip) => console.log('    http://' + ip + ':' + PORT + '/'));
  } else {
    console.log('  手机访问: 将电脑与手机连同一 WiFi，用手机浏览器打开本机局域网 IP');
  }
  console.log('  管理后台: http://localhost:' + PORT + '/admin');
  console.log('  默认密码: ' + ADMIN_PASSWORD);
  console.log('  可通过环境变量 ADMIN_PASSWORD 修改密码\n');
});
