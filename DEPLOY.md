# 线上部署说明

本项目 = **网页前端** + **Node 上传服务** + **Android App**。  
**GitHub Pages 只能放网页，不能跑 `server.js`。**

---

## 方案 A：整站部署（推荐，最简单）

前后端、上传、管理后台都在同一个地址。

### Render（免费档）

1. 把代码推到 **GitHub** 公开或私有仓库  
2. 打开 [Render](https://render.com) → **New → Web Service** → 连接仓库  
3. 设置：
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment:** 添加 `ADMIN_PASSWORD` = 你的强密码  
4. 部署完成后得到地址，例如：`https://zhuabao-xxxx.onrender.com`  
5. 浏览器访问该地址即可（首页、admin、API 同源）

**注意（免费档）：**

- 一段时间无人访问会休眠，首次打开较慢  
- 磁盘可能重启后清空，`data/` 里的照片会丢 → 演示够用，重要数据请自备存储  

### 手机 App 填写的服务器

填 Render 给的 **https** 地址，不要用 `localhost`。

APK 可放在仓库 `downloads/zhuabao-uploader.apk`，通过  
`https://你的域名.onrender.com/downloads/zhuabao-uploader.apk` 下载。

---

## 方案 B：GitHub Pages（网页）+ Render（API）

| 部分 | 托管位置 |
|------|----------|
| 诱导页、admin 页面 | GitHub Pages |
| 上传接口、存照片 | Render |

### 步骤 1：部署 API（Render）

同方案 A，先拿到 API 地址，例如 `https://zhuabao-api.onrender.com`。

### 步骤 2：配置前端指向 API

编辑 `public/config.js`：

```javascript
window.ZHUABAO_CONFIG = {
  apiBase: 'https://zhuabao-api.onrender.com',
};
```

（不要末尾斜杠）

### 步骤 3：开启 GitHub Pages

1. 仓库 **Settings → Pages**  
2. **Source:** GitHub Actions（本仓库已含 `.github/workflows/pages.yml`）  
3. 推送代码到 `main` 或 `master` 分支，等待 Actions 跑绿  
4. 访问：`https://你的用户名.github.io/仓库名/`  
   - 首页：`.../index.html`  
   - 后台：`.../admin.html`  

### 步骤 4：Android App

服务器地址填 **Render 的 https 地址**（不是 GitHub Pages 地址）。

---

## 方案 C：自己的服务器 / 云主机

```bash
git clone <你的仓库>
cd zhuabao
npm install
export ADMIN_PASSWORD=强密码
export PORT=3847
npm start
```

前面用 **Nginx** 反代并配置 **HTTPS**（手机浏览器更友好）。

---

## 不能只用 GitHub Pages 的原因

| 功能 | GitHub Pages | Node 服务 |
|------|--------------|-----------|
| 打开诱导页 | ✅ | ✅ |
| 接收照片上传 | ❌ | ✅ |
| 保存到 `data/uploads` | ❌ | ✅ |
| 管理后台读数据 | ❌ | ✅ |
| 下载 APK | ❌ | ✅ |

---

## 安全提醒

- 务必修改 `ADMIN_PASSWORD`，不要公开仓库里写真实密码  
- `data/` 已在 `.gitignore`，勿把用户照片提交到 Git  
- 仅用于安全教育/授权演示，勿用于未告知他人的生产环境  
