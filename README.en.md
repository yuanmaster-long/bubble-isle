# Tongyan · Under One Roof 0.3.0

Alpha release of a local companion chat application. See [Chinese instructions](README.md) and [art credits](ART-CREDITS.md). The code is MIT licensed. Bundled character and room art is separate and covered by its own terms. Character designs by [ZipZipPipe](https://www.pixiv.net/artworks/148186519), whale concept by 上善无形. The artist agreed to the noncommercial use described for this project.

Run node serve.mjs using Node.js 24 and open http://127.0.0.1:4277/ . Run node --test for offline checks. For an unpacked extension copy the web directory inside extension and load extension in developer mode. The Android build uses build-android.ps1.

Offline demo dialogue is scripted. Optional model providers may charge for requests. Configured providers receive context from the active room. Keys are session-only. Each app stores history separately. No cloud sync or background scheduler.


Version 0.3.2 adds Zero, a half-body companion in the DeepSeek private room. Drag the face to tilt the head, tap the bangs to nod and move individual strands, fins, sleeves or ribbons. See web/zero.js and ART-CREDITS.md for the animation code and separate art terms.
