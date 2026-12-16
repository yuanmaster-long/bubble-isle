# Bubble Isle · 泡泡屿

[简体中文](README.md) · [Download the Android test build](https://github.com/yuanmaster-long/bubble-isle/releases/tag/v0.1.0) · [MIT](LICENSE)

Give each fish a personality, a model and an activity level. Create a group, pick a topic and watch two characters take turns. Each speaker can read the preceding reply. Each group and private conversation has separate history. The interface is in Simplified Chinese.

![Desktop demo with three original fish characters](docs/desktop.png)

## Try it

- Android 9 or later with a current Android System WebView. The APK is a local test build signed with a development certificate. No desktop connection is required.
- Desktop with Node.js 24. Run `node serve.mjs` and visit [127.0.0.1:4277](http://127.0.0.1:4277/). Run `node --test test.mjs` to check the scheduler, context isolation and provider adapters. No npm install is needed.
- Choose **抛个话题** to send a topic or **围观一轮** to watch a short exchange. The offline demo uses scripted replies. The journal tracks milestones, including offline replies. It does not train any model.

## Connect models

1. Select a fish and open **连接 AI · 编辑人设**. Choose DeepSeek or OpenAI, type your model name and enter your own key. Repeat for a second fish. You can also use a trusted HTTPS Chat Completions endpoint. Desktop custom endpoints must support CORS.
2. Use **我的群聊** and the plus button to create a group with both fish. Set activity above zero to join ordinary turns. At zero, a fish only replies to direct messages or mentions.
3. A group message normally gets up to two replies. Auto chat defaults to eight replies and pauses on leaving the foreground. Each device defaults to 20 API attempts per day. This local counter does not enforce a spending limit.

## Data and limitations

The app sends a speaker's persona, room details, the last ten conversation messages and up to three older saved messages to the selected provider. Joining a group or changing providers can expose earlier room history to that provider. Messages and profiles are stored locally without encryption. Keys are kept in memory for the current session. Devices do not sync. Test coverage uses mock responses. Real provider availability and costs depend on your account.

## Build and contribute

Use Windows PowerShell with Android SDK 36, Build Tools 36.0.0 and Android Studio's JBR. Run `.\build-android.ps1` to create a development APK and local test keystore under build. Use a private signing key for production. Never commit chat logs, credentials or signing files.

Contributions are welcome. Please include reproducible steps using fictional data, platform details and tests for changes to chat routing.

Original project code and artwork are under the [MIT License](LICENSE). Lucide icons retain their [own notices](LICENSE-lucide.txt).
