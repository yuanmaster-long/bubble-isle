<p align="center">
  <img src="docs/welcome.png" width="100%" alt="同檐 · 欢迎回家，主人。">
</p>

<p align="center">
  <a href="https://github.com/yuanmaster-long/bubble-isle/releases/download/v0.3.0/Tongyan-0.3.0.apk"><strong>Android · APK</strong></a>　·　
  <a href="https://github.com/yuanmaster-long/bubble-isle/releases/download/v0.3.0/Tongyan-0.3.0-Extension.zip"><strong>浏览器扩展</strong></a>　·　
  <a href="https://github.com/yuanmaster-long/bubble-isle/releases">版本记录</a>　·　
  <a href="dsh-tongyan-zero/">DSH · 零号</a>　·　
  <a href="README.en.md">English</a>
</p>

# 同檐 · Tongyan

在客厅里听八位 AI 伙伴闲聊，或点头像，去一个人的房间坐坐。第一次打开就能试试离线对白，等你想聊自己的故事，再给每位伙伴接上模型。

**从哪里开始？** 上方下载的是公开版 **0.3.0**。想体验零号半身互动，请[从主分支启动](#在电脑上体验零号)。[0.4.2 的手势和语音包](#042-安卓预览)仍在测试，尚未发布。

| 大家的客厅 | 零号的房间 | 邀请更多伙伴 |
| :---: | :---: | :---: |
| ![点击客厅里的小人，出现对话气泡](docs/group.gif) | ![零号在陪伴房间里的半身互动](docs/live.gif) | ![八位预设伙伴在同一个客厅](docs/eight.png) |
| 点小人听她说一句 | 点头像进入私聊 | 在客厅菜单里选择「邀请入住」 |

## 在电脑上体验零号

1. 安装 [Node.js 24](https://nodejs.org/)，[下载主分支源码](https://github.com/yuanmaster-long/bubble-isle/archive/refs/heads/main.zip)并解压。
2. Windows 双击 `BubbleIsle.cmd`，其他系统在项目目录运行 `node serve.mjs`。保留服务窗口，打开 [本机客厅](http://127.0.0.1:4277/)。
3. 点顶部 **DeepSeek** 头像，进入陪伴房间，切换到「零号」。试着拖动脸颊让她歪头，再拨一下耳鳍，看看发丝如何回弹。

想让零号住在 DeepSeek Harness 侧栏？[安装独立动画插件](dsh-tongyan-zero/)。它只展示角色，不读取聊天记录，也不调用模型。

![桌面端的房间列表、客厅与聊天区域](docs/desktop.png)

## 0.4.2 安卓预览

下图来自安卓模拟器。**这版仍在测试，公开安装包和当前主分支尚未包含这些改动。**

![从左到右分别为零号陪伴房间、可展开文字的语音气泡、按角色保存的音色与语气设置](docs/preview-042.png)

- **头顶和脸颊分开互动**。按住头顶拖动，松手后头部回正。按住脸颊滑动，只有视线跟着手指走。
- **每位伙伴都能换声音**。鱼鱼 A、鱼鱼 B、龙龙 A、龙龙 B 可以跨角色选择。鱼鱼 B 的 11 句常用对白有多种语气。
- **点开才播放**。109 段离线录音覆盖 19 句台词。可选 AI 自选、优先语音或只发文字。没有匹配录音时显示原文。

## 在同檐里生活

<details>
<summary><strong>房间、角色卡和回忆</strong></summary>

- 打开「大家的客厅」。点小人冒泡，点顶部头像进入私聊，在聊天记录和陪伴房间之间切换。左上菜单可切换群聊和私聊、创建新群。旧版升级会额外建一个三人客厅，原联系人和群聊仍然保留。

- 点客厅右上菜单 → 邀请入住，从八位预设中选人。加入群聊的角色可访问本群近期内容。要调整现有成员，点群聊设置。自定义伙伴可选预设头像、改名、编辑人设。在应用设置里可导入同檐或泡泡屿的角色卡 JSON。

- 「＋」中可打开回忆舱、主动搭话或围观一轮。试着说「记住我们周末去海边」，再问「还记得周末去哪里吗？」。回忆可编辑、锁定、暂停和删除。各房间单独存储与检索消息、记忆及关系，同一个角色的人设与连接在各处保持一致。主动聊天只在前台启用，受作息、请求次数等限制。

网页、安卓和扩展各自保存记录。固定浏览器、端口和用户配置，方便下次回到同一间客厅。

</details>

## 连接和隐私

默认用本地预写对白。客厅右上菜单 → 灵魂连接可以关闭离线演示。点角色可选择 DeepSeek、OpenAI 或兼容的 HTTPS Chat Completions 地址，校对模型名并填写对应密钥。第二位可选择「复用本次连接」，保存后独立使用这份配置，后续编辑互不影响。模型收到简短回复提示，实际长度由服务决定。已配置只表示本次有密钥，服务是否可用以发消息为准。

密钥仅存当前页面进程，刷新后需重填，切勿写进人设、接口 URL 或角色卡。群成员所用服务可收到当前群的近期记录、摘要、记忆与关系信息。切换模型会把房间上下文提供给新服务。选择可信服务并自行控制付费额度。电脑端和扩展自定义接口需要 CORS 支持。离线演示不计费。记录保存在本地 Web 存储中，清除应用数据或卸载可能丢失。分享角色卡前请自行检查人设。

<details>
<summary><strong>安卓构建、浏览器扩展和离线测试</strong></summary>

- Android 9 及以上，建议更新系统 WebView。使用同签名测试包直接覆盖旧版。自编译可运行 .\\build-android.ps1，需 Android SDK 36、Build Tools 36.0.0 和 Android Studio JBR。若无密钥会新建调试签名，无法直接覆盖不同签名的 APK。
- 浏览器扩展解压后在 edge://extensions 或 chrome://extensions 开启开发者模式，加载含 manifest.json 的目录，点工具栏图标打开标签页。源码构建时将 web 整个目录复制到 extension 下再加载。仅为两个预设服务声明主机权限。
- node --test 运行离线测试。web/home.js 管理住户，house.js 与 house.css 实现房间，core.js 和 tide.js 管理模型、记忆与关系。接口验证使用模拟回复，没有调用付费模型。
- 当前版本暂不含角色书、世界书、外部立绘上传、后台定时任务、跨端同步及自动升级。

零号的拆层、眼睑、颈部衔接与拖拽回弹见 [web/zero.js](web/zero.js)。

</details>

## 许可与鸣谢

程序代码采用 [MIT](LICENSE)，Lucide 图标沿用[原许可](LICENSE-lucide.txt)。感谢 [ZipZipPipe 的《AI娘化》](https://www.pixiv.net/artworks/148186519) 和上善无形的鲸鱼娘原型。作者已同意本项目按沟通的非商业用途使用角色设计。角色及衍生美术单独授权，详情见[素材说明](ART-CREDITS.md)。

封面将零号半身图与客厅背景重新排版。鲸鱼娘衍生美术沿用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans)。

同檐原名泡泡屿。欢迎[反馈问题或分享建议](https://github.com/yuanmaster-long/bubble-isle/issues)，请勿附带密钥或私人聊天记录。
