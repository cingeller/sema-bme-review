# SEMA V3 工程审计与交接边界

## 现状

正式站是 GitHub Pages 托管的静态原生 HTML/CSS/JavaScript，根目录有 .nojekyll，仓库无自定义 Pages workflow。最近一次由 main 的 78343bb 成功部署。匿名 Pages 设置接口返回 404，未直接读取管理配置。正式页面的课件讲解、样式及部分脚本嵌在各 HTML 中。新分支新增 content、preview-template、tools 和 docs，现有站点路径将留作兼容。

| 组件 | 已查实的入口或文件 | V3 提案 |
| --- | --- | --- |
| 课程、大厅和学术 | index.html、academic.html、各科“从这里开始” | 入口按实际学习任务审核。原 URL 保留 |
| 6145 教学分入口 | 6145/三份资料对照精讲.html、6145/期末闭卷复习.html、6145/逐句读原课/、book.html、照片.html、HW1与HW2中英详解.html | 专题、练习与同课件深链接并存。先对照内容差异，再讨论同主题呈现 |
| 计划、记录和复习 | 首页含计划、进度、主动回忆和目录；课程页有勾选和批注入口 | 不在本分支换路由、状态算法或存储 key |
| 内容预览 | tools/build_content.py、preview-template | 渲染与 JSON 分开，验证不写回源 |
| 静态资源 | images/、sema-atlas/、课程目录内的 PDF 等 | 已有公开范围保持原样；新增受控文件只留本地 |

[文件与大小](FILE_INVENTORY.csv)、[导航和目标](NAVIGATION_INVENTORY.csv)、[静态链接待核](LINK_ISSUES.csv)、[存储键](STORAGE_KEYS.csv)、[统计与相同内容](AUDIT_COUNTS.json)。链接结果是本地静态解析，不包括外站可用性、脚本动态路径或锚点的全部浏览器测试。部分资料路径在旧环境里设计为桌面附件。存储表只列可静态识别的键，不导出用户已有的记录内容。数据结构与导航等已识别事项待继续核对。

## 发布与保护

- 基线全历史保存在本机 SEMA-V3/retained-local/production.bundle。可先运行 `git bundle verify production.bundle`，再 `git clone production.bundle recovered-sema` 到新的目录。原 checkout 保持停在 main。
- 同目录的 working.patch、index.patch 和 working-status.txt 是停工快照。工作树没有未提交的已跟踪改动；四个未跟踪的 oxys 文件按原相对路径保存在 untracked/。
- prior-work/ 是旧工作目录的完整快照。prior-work/contrast-site/publish/ 是上一轮对比度修正的暂存页面，steps.txt 是未推送的 6145 图内步骤扩写，含 29 页。prior-work/four-courses/ 留有旧 2,329 页抽取及验证资料。要恢复未推送页面，可把该暂存目录与开发副本比较，确认范围后按路径逐项应用。
- 分支开发不用正式站的浏览器 origin。保留现有旧 URL、localStorage 和用户记录；后续迁移须先准备备份和兼容测试。本次没有更改 GitHub Pages 设置，也没有合并申请或部署分支。

## 职责

ChatGPT 主审源内容、双语、考点与信息架构。Codex 维护资源路径、验证和生成。Gemini 仅在独立 UI 包中实现视觉。资料权限、最终入口和视觉定稿由用户确认。测试中的样本数据与正式数据区分。
