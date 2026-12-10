# SEMA V3 教学内容交接

从 **content-review** 开始审阅。正式基线是 `78343bbe27a1be6b2536fbc6c49abf9cfa66bf9d`，正式站使用现有静态 HTML/CSS/JavaScript。这个分支提供独立编辑源和预览，正式 HTML 尚未切换到新生成流程。

## 第一批可改文件

| 课程 | 链路 | 建议试审 |
| --- | --- | --- |
| BME6145 | [13 份讲义](content/lectures/BME6145) · [教材版本](content/resources/BME6145-books.json) · [98 张照片定位](content/resources/BME6145-photos.json) · [主题草案](content/topics/BME6145.json) | [LN02 第 36–37 页](content/lectures/BME6145/LN02.json)，只改内容，不改变输入、权重或结论 |
| BME6111 | [9 份讲义](content/lectures/BME6111) · [主题草案](content/topics/BME6111.json) | 先审电路、测量与信号处理术语 |
| BME6101 | [16 份讲义](content/lectures/BME6101) · [主题草案](content/topics/BME6101.json) | 先审力学假设、单位与傅里叶计算 |
| BME5110、BME6123 | [总索引](content/index.json) | 暂排在优先三科之后。6123 的旧批注提取未完整，旧网页仍可查 |

前三科共有 1,696 个已拆出的原页讲解。本次只转录现有网页里的「原页详细讲解」为可编辑字段，没有重新编写答案。题库、双语表格及同页其余旧说明仍可沿原网页检查。该批内容为草稿，已关联的页码与图片不表示教学结论已审核。

## 怎么改

1. 使用 GitHub 连接明确读写 `content-review`，编辑 `content/lectures/BME…/*.json`。正文位于 `slides[].paragraphs[].zh`；有经过逐段核对的英文后再写 `en`，缺失保留 `null`。
2. 保留 `lectureId`、`slide.id`、`paragraph.id`、`physicalPage`、`figurePaths`。要增段时给一个该页未使用的后缀。示例 `BME6145.LN02.p037.b01` 中，037 是文件物理页，即旧链接的 `#p37`。印刷页码仅在原件可确认时填写。
3. 保存时沿用原分支，使用最新文件 blob SHA 更新。公开仓库的分支也对外可见。只有现有公开内容的修改可进入分支；原教材、未公开的批注、私人资料和待发草稿走本地受控资料包。
4. 内容审核状态独立记录。评审通过后可以将 `status.editorial` 改为 `chatgpt-reviewed`，并加上审阅者、日期和依据。构建不会修改这些字段。

从分支根目录运行：

```powershell
python tools/build_content.py
python tools/build_content.py --lecture BME6145.LN02 --output ../lesson-preview
python -m http.server 8761 --bind 127.0.0.1 --directory ../lesson-preview
```

预览文件是 `BME6145.LN02.html#p37`。生成器只读 JSON 和原图，只向仓库外输出。它会校验标识、页数及图像路径；现有站继续走原网址。后续接入正式构建需独立评审。

## 原始资料和版本

- 本届 Alan Book 2026 V1.1 为 148 页，往届上传文件为 113 页，分别使用 `BME6145.book.current`、`BME6145.book.previous`。章节范围参见教材版本索引。跨版关联目前只有按章节核对的候选，不能用往届页码替代本届页码。
- 既有 [本届教材网页](6145/逐句读原课/book.html) 有 148 个页卡。当前网页的术语和双语表只是既有笔记，尚未认证为逐段翻译。受控包内的原始文本索引带独立段落候选 ID，PDF 行块仍需和正文分段复核。
- 往届批注页有独立逐页待辨认索引。读取未得到可用的非链接批注对象，手写及圈画需看原图核查。
- 本机从工作区 `SEMA-V3/private-resources/` 获取 `BME6145-controlled.zip`、`BME6111-controlled.zip`、`BME6101-controlled.zip` 及 `local-resource-index.json`。每个包提供原材料、课件逐页图及文本索引。包内图为原网站压缩图，需要看细节时用同包原始 PDF/PPT。
- 课堂照片保留旧照片锚点、可用原图及显式引用。本轮尚未逐张辨认手写，也没有认定任何往届批注为本届重点。
- 三科主题提案先做讲次和教材章级对照。Homework、Tutorial、例题、照片的逐题关联及重复知识点仍需主审确认；无证据的字段保留待核。

备份恢复、工程边界和已知缺口见 [工程审计](docs/ARCHITECTURE.md)。教师教材或私人草稿无法从公开分支下载时，请由用户指定私有接收处。

逐题映射的第一批证据见 [题目来源](content/resources/topic-evidence.json)。6145 另有 [跨版主题定位](content/resources/BME6145-version-crosswalk.json)，已按质心法、初温、顺序交叉、蚁群几个术语定位到具体物理页。两套教材的独立逐页图片和文本见本地 `BME6145-book-current-pages.zip` 与 `BME6145-book-previous-pages.zip`。

教学附录：[两科 Cheat Sheet](docs/CHEAT_SHEETS.md) · [UI 接口与 Google AI Studio](docs/FRONTEND_CONTRACT.md) · [验证记录](docs/TESTING.md)。

受控教材图片包另有本地样页记录 `BME6145/books/previous/visual-review-samples.json`。已核对往届 p73 与本届 p102 的顺序交叉父代和交叉点，并关联 LN12a 物理第 66 页。其余批注关系仍按各条记录的状态处理。
