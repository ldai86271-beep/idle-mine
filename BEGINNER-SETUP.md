# 小白版：从电脑到 TapTap 测试包

按顺序做，不需要写代码。

---

## 0. 你需要准备

| 东西 | 用途 | 下载 |
|---|---|---|
| GitHub 账号 | 存放项目、跑云构建 | https://github.com/signup |
| GitHub Desktop | 不用命令行就能上传项目 | https://desktop.github.com/download/ |
| 一台 Android 手机 | 安装 APK 测试 | 你自己的手机 |
| TapTap 开发者账号 | 后面上传测试包 | https://developer.taptap.cn/ |

**先不需要装 Android Studio、Node、JDK。** 云构建会处理。

---

## 1. 安装 GitHub Desktop

1. 打开：https://desktop.github.com/download/
2. 下载 Windows 版。
3. 安装。
4. 打开后点 **Sign in to GitHub.com**，登录你刚注册的 GitHub 账号。

---

## 2. 在 GitHub Desktop 里新建仓库

1. 左上角 **File → New repository**。
2. 填写：
   - **Name**：`idle-mine`
   - **Description**：`放置小矿场`
   - **Local path**：`D:\Downloads`
   - **Initialize with README**：不勾
   - **Git ignore**：None
3. 点 **Create repository**。

它会创建文件夹：

```text
D:\Downloads\idle-mine
```

---

## 3. 把游戏文件复制进去

打开你现在的项目文件夹：

```text
D:\Downloads\游戏
```

复制下面这些到 `D:\Downloads\idle-mine`：

- `index.html`
- `styles.css`
- `favicon.svg`
- `src` 文件夹
- `tools` 文件夹
- `package.json`
- `capacitor.config.json`
- `README.md`
- `README-ANDROID.md`
- `LAUNCH.md`
- `.github` 文件夹
- `.gitignore`
- `start.bat`
- `share.bat`

**不要复制：**

- `node_modules`
- `android`
- `www`
- `dist`
- `motion-frames`

如果看不到 `.github` 或 `.gitignore`：

- 文件资源管理器 → **查看** → 勾选 **隐藏的项目**

---

## 4. 把项目发布到 GitHub

回到 GitHub Desktop：

1. 左下角 **Summary** 填：`first commit`
2. 点 **Commit to main**
3. 点上方 **Publish repository**
4. 名称保持 `idle-mine`
5. **Keep this code private**：
   - 想省事：取消勾选，用 **Public**（Actions 免费额度更充足）
   - 不想公开：勾选 Private（每月也有免费额度）
6. 点 **Publish repository**

---

## 5. 跑云构建，生成 APK

1. 打开你的 GitHub 仓库页面。
2. 点上方 **Actions**。
3. 左侧点 **Android Test Build**。
4. 右边点 **Run workflow**。
5. 分支选 **main**，再点绿色 **Run workflow**。
6. 等 5～10 分钟。

看到绿色对勾后：

1. 点进这次运行。
2. 页面最下面 **Artifacts**。
3. 下载 **idle-mine-debug-apk**。
4. 解压 ZIP，里面是：

```text
app-debug.apk
```

---

## 6. 装到手机上

1. 用 USB、QQ、微信或网盘把 `app-debug.apk` 发到手机。
2. 在手机上点 APK。
3. 如果提示“禁止安装未知应用”：
   - 设置 → 应用 → 特殊权限 → 安装未知应用
   - 允许你用的文件管理器/QQ/浏览器
4. 如果 Play Protect 提示风险，选择“仍要安装”。

装好后先检查：

- [ ] 能正常启动
- [ ] 竖屏正常
- [ ] 采矿、升级、广告按钮能点
- [ ] 5 秒测试广告能完整播放并领奖
- [ ] 切后台再回来，存档还在
- [ ] 杀进程重开，存档还在
- [ ] BGM/音效正常
- [ ] 返回键不会突然闪退

---

## 7. 同时注册 TapTap 开发者

现在就可以去：

**https://developer.taptap.cn/**

流程大致是：

1. 注册开发者账号
2. 选择开发者类型
3. 提交资料
4. 等审核（官方文档写约 2 个工作日）

审核期间不影响你先跑 GitHub 构建。

TapTap 文档：

**https://developer.taptap.cn/docs/zh-Hans/store/**

---

## 8. 如果构建失败

把 GitHub Actions 里红色那一段日志复制给我，重点看：

- `npm install` 是否失败
- `cap add android` 是否失败
- `gradlew` 是否失败

常见原因：

- `.github` 文件夹没上传
- 仓库默认分支不是 `main`
- `package.json` / `capacitor.config.json` 没复制
- Gradle/Android SDK 版本问题

---

## 9. 后面才做的事

这些先不用碰：

- 正式签名 release APK
- TapTap 上架资料
- 隐私政策/SDK 清单
- 真实广告 SDK
- 排行榜后端
- 图标/启动图
- 竖屏锁定和返回键优化

先把 **debug APK 跑起来**，确认游戏在手机上能玩，再进入下一阶段。
