# Android 相册上传助手

这是 **手机专用** 方案：点一次按钮后，系统会请求 **定位、相机、照片与视频、联系人** 权限，允许后自动采集并上传。

## 和网页的区别

| 步骤 | 手机浏览器网页 | 本 Android App |
|------|----------------|----------------|
| 点同意 | 只能打开相册让你选图 | 一次请求多项系统权限 |
| 自动传相册/视频/联系人/定位 | ❌ | ✅（授权后） |
| 下载后自动安装/自动运行 | ❌ 系统禁止 | 安装、打开仍需你操作（安卓规定） |

**网页里点「同意」无法直接拿到系统权限**；权限只能给 **已安装的应用**，且必须出现系统弹窗。

## Gradle 同步失败（连不上 GitHub / 超时）

若底部一直红字、`Connection timed out`、`github.com`：

1. 本项目已配置 **阿里云 Maven 镜像** 和 **腾讯云 Gradle 镜像**（见 `settings.gradle.kts`）
2. 菜单 **File → Sync Project with Gradle Files**
3. 仍失败时：**File → Invalidate Caches → Invalidate and Restart**
4. 或删除项目里的 `.gradle` 文件夹后重新打开项目
5. 需要代理/VPN 时，在 **File → Settings → HTTP Proxy** 里配置

同步成功前，`AndroidManifest.xml` 里红色 `@style` 等是正常现象，同步完会消失。

## 编译 APK（需 Android Studio）

1. 安装 [Android Studio](https://developer.android.com/studio)
2. 打开本目录 `android-app`
3. **等右下角 Gradle 同步完成**（进度条消失前 Build 菜单是灰色的）
4. 菜单 **Build → Generate App Bundles / APK(s) → APK**
   - 调试用：选 debug，无需签名
   - 或 **Build → Build APK(s)**（部分版本显示此项）
5. 将生成的 APK 复制到项目根目录：

   ```
   zhuabao/downloads/zhuabao-uploader.apk
   ```

5. 启动 `npm start`，手机访问网页即可下载安装

## 修改服务器地址

首次打开 App 可填写服务器，例如：

```
http://192.168.1.100:3847
```

须与电脑 `npm start` 的局域网 IP 一致，且手机与电脑同一 WiFi。

## 使用流程（给用户）

1. 手机浏览器打开网站 → **同意并下载 Android 助手**
2. 安装 APK（允许「未知来源」若系统提示）
3. **打开 App** → 点 **同意并授权** → 系统弹窗点 **允许**（可勾选「全部允许」）
4. 自动上传：定位、联系人（JSON）、照片与视频；相机权限用于授权标记（拍照需另行扩展）

**说明：** 修改代码后需在 Android Studio 重新 **Build APK** 并安装到手机。

## 源码

`app/src/main/java/com/zhuabao/uploader/MainActivity.kt`
