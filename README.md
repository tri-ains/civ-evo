# 机器能力与文明进化

[打开交互图谱](https://omnieleven.github.io/ains-cocreate-public/) · [公开批注](https://github.com/omnieleven/ains-cocreate-public/issues?q=is%3Aissue+in%3Atitle+%22AINS-Annotation%22) · [发布版本](https://github.com/omnieleven/ains-cocreate-public/releases)

图谱的「响应层依据」用来切换理论框架。页脚的版本号对应图谱发布版本。网站由 GitHub Pages 从 `main` 发布。

## 参与共创

- **提意见**：点页脚「批注」，再点图上的对象。也可以在对象说明卡内点「对这一处提建议」。GitHub 会带上对象、理论版本、社会域和视图链接。填完建议和依据后，在 GitHub 提交。所提交的内容会公开。
- **提出修改**：[创建自己的 fork](https://github.com/omnieleven/ains-cocreate-public/fork)，在 fork 的分支上改 `index.html`。直接用浏览器打开文件，或运行 `python3 -m http.server 8000` 后访问 `http://localhost:8000/`。
- **提交提案**：把自己的分支向本仓库 `main` 发起 Pull Request。说明改了什么、依据是什么和如何验证，并关联已有批注。维护者评审合并后，网站会自动更新。

## 发布

更新 `index.html` 中的 `MODEL_VERSION` 后，在 GitHub 为该次发布创建同名标签和 Release，例如 `v4.3`。保留图谱对象已有的定位键。若对象发生拆分或合并，在 PR 和发布说明里写明变化。

仓库起点为当时主线的 `index.html`，保留页面原有的研究内容和理论框架；公开协作在此仓库单独开展。
