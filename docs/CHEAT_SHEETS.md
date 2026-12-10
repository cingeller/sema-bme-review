# 两科 Cheat Sheet 编辑交接

- `content/cheatsheets/BME6111.json` 已导入现有英文手抄稿和中文对照两份 PDF 的文本。
- `content/cheatsheets/BME6101.json` 已导入现有英文四栏稿；未核实到逐条相同的中文 Cheat Sheet。保留中文待审入口。另有双语复习网页，不能直接当成等价对照稿。
- 目前是逐页抽取稿，旧硬换行保留。待审任务包括将正文重新分成同一 ID 的中英块、核公式及单位、选定需加粗内容、确认考试允许页数。源字段为空时生成器会明确报错，防止输出空白成品。
- `tools/build_cheatsheet.py` 使用 ReportLab。英数 Verdana，中文段使用微软雅黑回退。版式为 A4 横向、0.5 cm 页边距、5 栏、每栏 5.66 cm、栏距 0.1 cm、4 或 4.5 pt、0.9 倍行距。软件验证与真机打印分开记录。

从分支根目录运行：

```powershell
python tools/build_cheatsheet.py BME6111 en --output ../print-proofs/BME6111-en.pdf
python tools/build_cheatsheet.py BME6111 zh --output ../print-proofs/BME6111-zh.pdf
python tools/build_cheatsheet.py BME6101 en --output ../print-proofs/BME6101-en.pdf
```
