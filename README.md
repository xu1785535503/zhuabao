# 手机相册上传（安全教育演示）

**线上部署：** 见 [DEPLOY.md](./DEPLOY.md)（GitHub Pages 仅静态页，完整功能需 Render/云服务器）。

## 你要的效果 vs 实际能做到的

| 你的目标 | 纯手机网页 | Android App（本项目） |
|----------|------------|------------------------|
| 点同意就拿到系统照片权限 | ❌ | ✅ 在 **App 内** 点「同意并开始」后弹系统权限 |
| 自动传全部相册 | ❌ | ✅ 授权后自动 |
| 下载后自动安装、自动运行 | ❌ 系统禁止 | ❌ 仍需你点「安装」并「打开 App」 |

**结论：** 只能在 **Android 应用** 里接近你的目标；**网站里的「同意」不能直接等于系统权限**。

## 启动服务器

```bash
npm install
npm start
```

手机浏览器打开终端里打印的 `http://192.168.x.x:3847/`

## 编译 Android APK

1. 用 Android Studio 打开 `android-app` 文件夹  
2. Build → Build APK  
3. 复制 APK 到：`downloads/zhuabao-uploader.apk`  
4. 重启 `npm start`

## 用户流程（Android）

1. 网页 → **同意并下载 Android 上传助手**  
2. 安装 APK → **打开 App**  
3. 填写服务器地址（与电脑 IP 一致）  
4. **同意并开始** → 系统「允许访问照片」→ 自动上传  

管理后台：`http://localhost:3847/admin`（密码 `admin123`）

## iPhone

无法侧载本 APK。自动传相册需上架 iOS App，当前仅支持网页手动选图。
