<p align="center">
  <img src="docs/welcome.png" width="100%" alt="Tongyan · Under One Roof">
</p>

<p align="center">
  <a href="https://github.com/yuanmaster-long/bubble-isle/releases/download/v0.3.0/Tongyan-0.3.0.apk"><strong>Android · APK</strong></a>　·　
  <a href="https://github.com/yuanmaster-long/bubble-isle/releases/download/v0.3.0/Tongyan-0.3.0-Extension.zip"><strong>Browser extension</strong></a>　·　
  <a href="https://github.com/yuanmaster-long/bubble-isle/releases">Releases</a>　·　
  <a href="dsh-tongyan-zero/">DSH · Zero</a>　·　
  <a href="README.md">简体中文</a>
</p>

# Tongyan · Under One Roof

Meet up to eight preset AI companions in a shared living room, or tap a portrait to chat privately. Try scripted conversations offline before connecting a model. Each companion can use a different provider.

**The downloads above are version 0.3.0.** Run the main branch for Zero's interactive portrait. The Android 0.4.2 preview below is still in testing.

| Living room | Zero's room | Eight companions |
| :---: | :---: | :---: |
| ![Tap a small character to see a reply](docs/group.gif) | ![Zero in companion mode](docs/live.gif) | ![All eight residents](docs/eight.png) |

## Meet Zero on your computer

1. Install [Node.js 24](https://nodejs.org/) and extract the [main branch ZIP](https://github.com/yuanmaster-long/bubble-isle/archive/refs/heads/main.zip).
2. Double-click `BubbleIsle.cmd` on Windows or run `node serve.mjs` from the project folder. Keep the server running and open [the living room](http://127.0.0.1:4277/).
3. Select DeepSeek, enter companion mode and choose Zero. Drag her cheek to tilt her head or flick an ear fin. Explore the [animation code](web/zero.js).

For the animation alone, try the [DeepSeek Harness sidebar plugin](dsh-tongyan-zero/). It does not read conversations or call a model.

![Desktop rooms and chat](docs/desktop.png)

## Android 0.4.2 preview

These emulator screenshots show work in progress. The public downloads and main branch do not yet include these changes.

![Companion room, voice message and per-character voice settings](docs/preview-042.png)

- Drag from the crown to move the head. Drag from the face to guide the eyes.
- Assign one of four voices to each character. Fish B includes several tones for 11 lines.
- Tap to play a recording or reveal the text. The offline pack has 109 recordings of 19 lines. Unmatched replies appear as text.

## Privacy and development

Offline dialogue is scripted. Connected services may charge for requests and receive recent messages, summaries, memories and relationships from the active room. Switching providers can share that context with a new service. Keys last for the current session. Each client stores its own history locally. Clearing app data can erase it.

Run `node --test` for offline checks. For the unpacked extension, copy `web` inside `extension` and load it in developer mode. For Android, use `build-android.ps1` with SDK 36, Build Tools 36.0.0 and Android Studio JBR. Updates require the same signing key.

## Credits

[MIT](LICENSE) covers code. [Lucide](LICENSE-lucide.txt) retains its own license. Character designs by [ZipZipPipe](https://www.pixiv.net/artworks/148186519), based in part on the whale character by 上善无形. The cover pairs the adapted portrait with the living room. Whale derivatives follow [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). See [artwork terms](ART-CREDITS.md) for noncommercial use and attribution.

[Report an issue](https://github.com/yuanmaster-long/bubble-isle/issues) without sharing keys or private conversations.
