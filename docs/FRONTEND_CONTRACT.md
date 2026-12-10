# 前端接口与 UI 交接

## 当前可用契约

- `content/index.json` 为讲义目录。每项有稳定 ID、内容文件、原课件媒体标识、旧 URL 和页数。
- 每份讲义的 slide ID 稳定，物理页决定旧网页锚点。每页可以有多张图、多个中英段落、独立来源和审核状态。未确认的数据允许 null。
- 主题与资料走多对多引用，见 `content/topics/`。下游展示层只能读取教学数据。内容修订由 content-review 完成。
- 正式任务、计划、笔记、进度、存储和备份仍走旧站逻辑。查 [静态存储键](STORAGE_KEYS.csv)，现阶段没有承诺新的业务接口或迁移完毕。
- 本机 `SEMA-V3/ui-preview.zip` 提供虚构数据和独立原生前端界面。可在 127.0.0.1:8762 运行，使用与正式站不同的 origin，包内也不保存浏览器状态。

## AI Studio 接入

官方说明提供 Build 的 “Add files → Import from GitHub”，Settings 的 GitHub 同步和 ZIP 导出。当前账号及目标分支的导入行为尚未核实。使用独立测试仓库或让 Gemini 按联调包导入可用文件，由用户确认权限。避免连接真实内容仓库和默认分支，也无需启用 Google 部署。若遇到连接或分支限制，导出 ZIP 后本地比较改动，再由工程方集成。

- [Google AI Studio Build 官方说明](https://ai.google.dev/gemini-api/docs/aistudio-build-mode)

## 待审视觉与体验

以 V3 策划书的 iPad 横屏为基线。拟定的固定 App Shell、可拖动地图、读图工作台与无障碍交互需要在一门课原型上验证。人物、主题色、入口归并及最终交互由产品审阅后决定。此联调页仅用于验证数据，不代表任何视觉方案已定稿。
