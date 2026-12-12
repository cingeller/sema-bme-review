# 内容接口变更

首批接入 BME5110 L01 P1–P6。保留现有 p1–p51 锚点、原图与详解关系及学习复选框。布局需承载原图放大、双语详解、长段落、公式和答题步骤，以及嵌入教学 SVG 或交互组件和 PDF 阅读。角色等浮动元素不得遮挡原图、教材和操作入口。

现有结构化内容采用 schemaVersion、courseId、lectureId、originalResourceId 与 slides。在 slides 内按稳定 ID、physicalPage、printedPage、figurePaths、status 与 paragraphs 关联内容。此次修订来自更新的正式 HTML，采用现有页面结构。旧 JSON 的 sourceCommit 早于本轮正文，接入时不可用旧 JSON 覆盖新版文章。原件留在私有资料库。
