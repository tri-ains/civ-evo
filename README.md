# 机器能力与文明进化

[打开 Cloudflare 图谱](https://civil-map-1fq.pages.dev/)

读者可直接在底部批注胶囊输入，点定位图标后在图上选择对象，或从说明卡直接打开批注。左上角版本按钮用于切换已发布版本。文字提交后进入 D1 维护者收件箱。支持录制最多 30 秒的语音，转成可编辑文字后再提交。原始音频不入库。维护者可在 Cloudflare 控制台的 D1 数据库 `tri-ains-annotations` 中查看，`view` 字段保存版本和节点定位链接。

## 发布

- `public/index.html` 是正式主线。`public/versions/` 保存已审核快照，`public/versions.json` 决定版本菜单。主线发布时用新的版本标识，并同时保存对应快照。
- 只对已审核、可公开的提交运行 `node scripts/add-snapshot.mjs <git-ref> <公开名称>`，检查导出的 HTML 和目录，再随站构建发布。读者打开静态快照，不需要仓库账户。
- 构建运行 `node scripts/build-pages.mjs`，将 `dist/pages/` 部署到 Cloudflare Pages 项目 `civil-map`。静态页面直接由 Pages 托管，只有 `/api/annotations` 和 `/api/transcribe` 走 Pages Functions。
- Pages 生产环境绑定 D1 数据库 `tri-ains-annotations` 为 `ANNOTATIONS`，绑定 Cloudflare 内部语音服务 `tri-ains-speech` 为 `WHISPER`，配置 `PUBLIC_HOST=civil-map-1fq.pages.dev` 和 `TURNSTILE_SECRET`。语音服务由 `speech.mjs` 部署，使用名为 `AI` 的 Workers AI 绑定和 `nodejs_compat` 兼容标志，关闭公网地址。数据库结构见 `migrations/`。
- 语音每日限 100 次，每次最多 30 秒，UTC 零点重置。旧 Pages 和 Workers 地址都使用 `redirect.mjs` 跳转，保留页面路径和定位参数。
