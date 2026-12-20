# dsh-tongyan-zero · 同檐 · 零号

把《同檐 Tongyan》里的 **零号半身 2D 交互动画** 单独放进 DeepSeek Harness 的右侧栏。
只有动画，不带客厅，不带聊天，不调模型，不存数据。

- 原版 `web/zero.js` + `zero.png` 原样复用：眨眼、晃头、发丝摆动、点一下会应声（触摸反馈）。
- **四套代码画的背景**：白色、黑色、高科技黑（默认）、蓝色。左下角四个小圆点切换，选择记在 `localStorage`；
  也可以用 `?theme=white|black|tech-black|blue` 指定。
- **输入区一键开关**：输入框左边多一个「零号」小按钮，点一下就在右侧栏打开（或切到）同檐 · 零号 tab。
- 右侧边栏的引导页里也有一张「同檐 · 零号」卡片。
- 只读静态页：宿主半侧只做 `/tongyan-zero/` 的静态文件托管（`ctx.webServer`），没有 API、没有存储、不读会话。

> 原作：[同檐 Tongyan — 大家的客厅](https://github.com/yuanmaster-long/bubble-isle)（Bubble Isle contributors）。
> 代码 MIT；角色与美术 CC BY-NC-SA 4.0（非商业、署名、相同方式共享），详见 [ART-CREDITS.md](ART-CREDITS.md)。

## 安装

在 DSH 里用插件管理工具，对着本目录（`dsh-tongyan-zero`）安装：

```
plugin_manager install_bundle   target = <本目录的绝对路径>
```

从 GitHub 安装时，指向本仓库的 `dsh-tongyan-zero` 子目录即可（本包就住在
[ yuanmaster-long/bubble-isle ](https://github.com/yuanmaster-long/bubble-isle) 的 `dsh-tongyan-zero/` 下，
`package.json` 里带 `dsh.bundle`；插件市场里的那一条就是它）。

装好后完全退出 DSH 再打开。

要求 **DSH ≥ 0.2.3**（`engines.dsh: ">=0.2.3"`）；`/tongyan-zero` 路由显式声明 `auth: 'required'`，走 DSH 的
宿主路由准入（没有已登录 Peer 的请求会被拒绝）。

## 用

- 右侧栏（或 ⌘/Ctrl 布局按钮 → 打开右侧边栏）→ 引导页里的 **「同檐 · 零号」** 卡片，点开就是零号。
- 或者输入框左边点 **「零号」** 按钮：`ctx.sidebarRight.openTab('tongyan-zero')`。
- 左下角四个色点换背景：白 / 黑 / 高科技黑 / 蓝。
- 点零号本人 → 眨眼摇摆 + 一句话。

## 文件

- `index.js` — 宿主半侧：`ctx.webServer.register` 前缀 `/tongyan-zero`，只读静态文件。
- `client.js` — 客户端：`sidebarRightTabs.register`（kind `tongyan-zero`）+ `sidebar.right.pane.tab` 的 iframe +
  `conversation.input.left` 的「零号」按钮。
- `assets/web/companion.html`、`companion.js`、`zero.js`、`zero.png`、`zero-bg/*.svg`。

## 许可

- 代码：MIT（`LICENSE`）。
- 美术：CC BY-NC-SA 4.0，署名与使用范围见 `ART-CREDITS.md`。
- 图标许可：`LICENSE-lucide.txt`。
- 非商业同人作品，与 DeepSeek 官方无关。

---

## English

**dsh-tongyan-zero** puts Tongyan's *Zero* half-body 2D character into DeepSeek Harness's right sidebar: the original
`zero.js` / `zero.png` animation (blink, sway, touch feedback), four code-drawn backgrounds (white / black / tech-black /
blue), and a one-click 「零号」 button in the composer row. No chat app, no model calls, no storage — only a static
`/tongyan-zero/` route and a right-sidebar tab. Code MIT, art CC BY-NC-SA 4.0 (see `ART-CREDITS.md`).
