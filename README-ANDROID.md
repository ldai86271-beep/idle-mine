# Android / TapTap 测试包

首版继续使用页内 **5 秒测试广告**，暂不接原生广告 SDK。

## 当前已准备

- `package.json`：Capacitor 6 + 脚本
- `capacitor.config.json`：`com.idlemine.pixel` / `放置小矿场` / `www`
- `tools/sync-www.mjs`：把单文件游戏同步到 `www/index.html`
- `assets/`：应用图标、启动图源文件
- `.github/workflows/android.yml`：GitHub Actions 云构建 debug APK
- 原生适配：切后台暂停 BGM、锁定竖屏、深色状态栏/导航栏
- 广告：5 秒测试广告，看完自动发奖

## 本地构建

需要：

- Node.js 20+
- JDK 17
- Android Studio / Android SDK

```bash
npm install
npm run web:sync
npx cap add android
npx cap sync android
npx cap open android
```

Android Studio 里运行到真机，或：

```bash
npm run android:debug
```

APK 输出：

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

## 云构建

把项目推到 GitHub，Actions 里运行 **Android Test Build**，下载 `idle-mine-debug-apk`。

如果 `android/` 已经提交并改过原生代码，CI 会跳过 `cap add`，直接 `cap sync`。

## 上架前

1. 改 `capacitor.config.json` 的 `appId`，不要和别人的包名冲突。
2. 生成 release keystore，配置签名；debug APK 只适合内部测试。
3. TapTap 开发者账号创建测试包，上传 APK/AAB。
4. 补隐私政策、SDK 清单、权限说明、未成年人保护材料。
5. 首版测试广告保留；后续再替换 `showRewardedAd()` 接真实激励视频。

## 调试入口

Web 版用：

```text
index.html?debug=1
```

APK 内暂时只保留正式界面。需要内部调试时，可以在打包前临时把 `index.html` 里的 `btnDebug` / `btnLeaderboard` 的 `hidden` 去掉，或者后续加一个“连点标题 5 次”的隐藏入口。

## 注意

- `www/` 和 `android/` 默认被 `.gitignore` 忽略，因为它们由脚本/CI 生成。
- 一旦开始修改原生 Android 代码（广告 SDK、TapTap 登录、权限），要把 `android/` 从 `.gitignore` 移除并提交。
- 当前 `appId` 只是占位，正式上架前必须改。
