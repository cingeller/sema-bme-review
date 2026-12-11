# SEMA 教学内容交接

## 分工与验收

| 角色 | 负责事项 |
| --- | --- |
| ChatGPT | 核对课件原页，编写初学者详解、算例、自测与双语术语，修订教学内容。 |
| Gemini | 在 `ui-redesign` 设计并实现桌面、手机和 iPad 的布局及交互，提供可操作预览。 |
| Codex | 整合内容与 UI、部署正式站并负责移动端最终验收。验证首页到章节、原图放大、图文排列、旧链接、PDF 阅读和下载。 |

验收记录应分别标明窄窗口模拟和真机结果。没有真机可用时，记录已测范围及待确认的机型和浏览器。

## 仓库与入口

| 位置 | 用途 |
| --- | --- |
| `cingeller/sema-source-materials-v31:content-review` | 教学稿和审核记录。原始教材、未授权页面及私人批注留在私有仓库。 |
| `cingeller/sema-bme-review:main` 的 `content/v1/BME6145/` | 网站实际读取的、获准公开的教学数据。 |
| `index.html` → `6145/三份资料对照精讲.html` | 正式首页的 BME6145 主入口。 |
| `6145/逐句读原课/book.html#p29` | 教材物理页直达入口。课程页内阅读器使用同一原页和同一教学数据。 |
| `exam-sheets/index.html` | BME6111、BME6101 双语 PDF 在线阅读与同源下载。 |

## 内容接口 v1

UTF-8 JSON，顶层使用 `schemaVersion: 1` 和 `course: "BME6145"`。保持现有物理页码、HTML 锚点、照片号和课程编号。教学文字作为文本渲染，可直接使用中英文、Unicode 公式和上下标。

| 文件 | 键与字段 |
| --- | --- |
| `textbook-current.json` | `edition` 和 `pages`。全部 139 页正文（物理页 10–148）使用 `BME6145.book.current.p029` 形式作为键。第 29–41 页的记录采用 `page`、`pairs`（有序的 `[英文, 中文]`）和 `note`。其他正文页采用 `page` 与 `section`，栏目为 `revision`、`heading`、`englishLabel`、`english`、`chineseLabel`、`chinese`、`source`。编辑保留字段结构和编号。原页、其他补充解释、引用锚点和静态回退继续可用。 |
| `topics.json` | `sets` 按原有章节锚点 `c1`–`c8` 映射教材物理页段、讲义与页段、照片号和作业锚点；`verified` 以现有照片号为键；`tutorialLessons` 以章节锚点为键，条目为 `[标题, 对应教材页, 英文, 中文]`。 |

知识点引用示例为 `BME6145.book.current.p029`、`BME6145.LN02.p007`、`BME6145.photo.246`、`BME6145.T02.p001`。印刷页码和投影片编号可放进说明，资源主键使用 PDF 或 PPTX 物理页。现有教材、照片和讲义图片由原网页中同源相对 URL 解析。附加素材先核对授权，原始图的私有索引只在资料仓库使用。

### 提交及预览

1. 日常校对提交到私库 `content-review` 的 `reviewed-content/`，注明课程、资料版本与物理页。公开版本由显式的 `publication/site-content/v1/BME6145/` 数据驱动。该目录专供经授权的成品，提交前检查没有原始资料、私人批注、长段原文、密钥与内部审核记录。
2. 公开数据同步流程使用现有 `sema-publication` 环境及专用部署密钥。直接在公开仓库更新同一 JSON 路径也会随 GitHub Pages 的 `main` 发布。日常正文修订无需改 HTML。旧式逐页解释和其他课程目前保留原生成链路。
3. 在网站仓库工作目录运行 `python -m http.server 8762 --bind 127.0.0.1`，从 `http://127.0.0.1:8762/` 走正常首页入口。测试教材直达页和课程内嵌阅读器。调试时 `data-reviewed-source="v1"` 表示该页已从 JSON 读取。
4. 内容数据使用 HTTP 重新验证缓存。改动浏览器代码时同步更新脚本版本。确认 Pages 对应提交、公开普通 URL、移动宽度、原图与 PDF 阅读和下载后再报告发布成功。

## Gemini 预览

在独立的 `ui-redesign` 分支预览，复用 `content/v1/` 和已有路由、课程锚点。保留现有站点存储逻辑。使用同一静态服务器命令，本地独立端口预览。正式 Pages 发布分支为 `main`。

## 私有原页索引

私有资料仓库 `main` 下的 `private-review-v1/BME6145/tutorials/index.json` 对应 Tutorial 2–5 的 PPTX 物理页。三个课程的 `private-review-v1/<课程>/slides/index.json` 对应待视觉审核的独立高清原页，逐讲索引记录源 PDF、SHA-256、物理页和图片尺寸。PPTX 的截图内字样和公式需查看提取的图像。BME5110 Lecture 6 未找到独立原始讲义。

### BME6145 章节路由

课程入口仍为 `6145/三份资料对照精讲.html`，八章分别使用 `6145/chapter-01.html` 至 `6145/chapter-08.html`。单章正文锚点（例如 `chapter-04.html#new-p74`）可供 UI 和学习记录引用。旧入口的片段链接由 `chapter-redirect.js` 转到对应章节。闭卷自测和原始档案使用 `practice.html` 与 `resources.html`。UI 可复用 `.textbook-spread`、`.textbook-source`、`.textbook-explanation`；宽屏左右对照，窄屏上下排列。
