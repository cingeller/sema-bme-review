# 第二阶段本地预览

在 content-review 工作副本根目录运行。页面编号使用原课件物理页。输出目录必须在仓库外。

```powershell
python tools/build_content.py --lecture BME6145.LN02 --output ../stage2-preview/full
python tools/build_content.py --lecture BME6145.LN02 --pages 36-37,41 --output ../stage2-preview/pages
python tools/build_cheatsheet.py BME6111 en --output ../stage2-preview/BME6111-en.pdf
```

用浏览器直接打开生成的 HTML 或 PDF。若要以 HTTP 预览，运行：

```powershell
python -m http.server 8761 --bind 127.0.0.1 --directory ../stage2-preview
```

全讲路径为 `http://127.0.0.1:8761/full/BME6145.LN02.html`，指定页路径为 `http://127.0.0.1:8761/pages/BME6145.LN02.html#p36`。Cheat Sheet 可切换到 BME6111 zh 或 BME6101 en。BME6101 zh 等 ChatGPT 提供正文才可生成。五栏的格式细节见 [排版交接](CHEAT_SHEETS.md)。

构建前后的全部内容文件哈希已比对。审阅建议、数值对照、排版参数、日志放在工程资料中。学习预览只显示原图和当前 JSON 的授课段落。

## Google AI Studio 联调

1. 解压本地 `ui-preview.zip`，先在解压目录运行 `python -m http.server 8762 --bind 127.0.0.1`，访问 `http://127.0.0.1:8762`，验证下拉切页及英文缺失状态。
2. 打开 Google AI Studio 的 Build。要直接导入现有工程，官方流程是 **Add files → Import from GitHub**。仅在你已有获准用于 UI 的隔离仓库时使用，不连接 SEMA 正式仓库。该步骤不适用于上传课堂资料。
3. 当前不另建 GitHub 仓库。备用方案是在 Build 开一份独立 Web 预览，在提示词里粘贴解压出的 `index.html`、`preview.css`、`preview.js`、`fixture.json`，分别标明文件名。可以请 Build 保持 fixture 的字段和交互，使用其默认前端框架实现相同接口。实际账号是否有直接导入 ZIP 的入口尚未确认。
4. 在 Build 预览里同样切到第二页，确认无英文时仍显示中文。使用 Code 面板的 ZIP 下载交回界面代码，交接时排除真实课程材料、学习记录和部署配置。

[Google AI Studio Build 官方说明](https://ai.google.dev/gemini-api/docs/aistudio-build-mode)
