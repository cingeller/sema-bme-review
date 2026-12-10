# V3.1 协作与发布

- `main` 继续通过原方式服务正式站。教学 JSON 在 `content-review`。详见 [教学交接](../CONTENT_HANDOFF.md)。
- 原始教材、照片、提取文本使用私有资料仓库或桌面应急包。先确认仓库可见性再传。普通 ChatGPT GitHub 连接可用于读取授权文本。文件编辑、提交与 PR 使用具备写权限的 Codex 会话或用户已授权的其他写入工具。
- 视觉联调使用独立测试环境及脱敏数据。Google AI Studio 实际账号的指定分支导入和双向同步需要单独验证。
- GitHub Issues 是协作入口。任务注明课程或功能、来源、负责人、修改文件、验收条件和依赖。在 PR 中关联 Issue 并记录测试结果。共享仓库本身不会让三个聊天自动启动。
- 教学分支发生相关修改时，预览工作流校验页数、稳定 ID、图像路径、HTML 页锚点和输出文件范围。构建只读教学源，工作流不上传源码树、原始资料包或日志。Actions 成功后下载 `sema-teaching-preview`，打开其中的 `index.html`；首页记有提交 SHA。
- 正式发布需先审核允许公开的具体内容，验证旧入口、深链接和学习数据兼容，再通过获准的发布提交接入。此预览工作流没有 Pages 写权限。正式发布成功后以部署对应提交为准，回滚使用上一稳定提交的站点产物。
- [单讲和指定页预览](STAGE2_PREVIEW.md) · [Cheat Sheet](CHEAT_SHEETS.md) · [前端接口](FRONTEND_CONTRACT.md) · [工程边界](ARCHITECTURE.md)
