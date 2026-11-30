# 机器能力与文明进化

[打开 Cloudflare 图谱](https://tri-ains.shyee.workers.dev/)

读者在图谱中点「批注」并选择对象，或从说明卡直接打开批注。文字提交后进入 D1 维护者收件箱。支持录制最多 30 秒的语音，转成可编辑文字后再提交。原始音频不入库。维护者可在 Cloudflare 控制台的 D1 数据库 `tri-ains-annotations` 中查看，`view` 字段保存版本和节点定位链接。

## 发布

- `public/index.html` 是正式主线。`public/versions/` 保存已审核快照，`public/versions.json` 决定版本菜单。主线发布时用新的版本标识，并同时保存对应快照。
- 只对已审核、可公开的提交运行 `node scripts/add-snapshot.mjs <git-ref> <公开名称>`，检查导出的 HTML 和目录，再随站构建发布。读者打开静态快照，不需要仓库账户。
- Cloudflare Worker 的入口是 `worker.mjs`，静态资源目录是 `public/`。部署需要 `ASSETS` 静态资源绑定、`ANNOTATIONS` D1 绑定、`AI` Workers AI 绑定、`PUBLIC_HOST` 变量和 `TURNSTILE_SECRET` 密钥。数据库结构见 `migrations/`。语音服务每日限 100 次，每次最多 30 秒，UTC 零点重置。
