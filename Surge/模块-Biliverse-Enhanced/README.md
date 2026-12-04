# 哔哩哔哩增强模式

## 说明

哔哩哔哩增强模式：首页/分区/我的页自定义，功能增强。

## 文件

- `Biliverse.Enhanced.PreferencePanes.json`
- `Biliverse.Enhanced.sgmodule`
- `bridge.mjs`
- `enhanced-api.js`
- `enhanced-request.js`
- `enhanced-response.js`
- `home.html`
- `home.json`
- `theme.css`
- `上游/` —— 上游原件与副本：
- `原版-Biliverse.Enhanced.PreferencePanes.json`
- `原版-Biliverse.Enhanced.sgmodule`
- `原版-api.js`
- `原版-bridge.mjs`
- `原版-home.html`
- `原版-home.json`
- `原版-request.js`
- `原版-response.js`
- `原版-theme.css`

## 安装

- Surge：`https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-Biliverse-Enhanced/Biliverse.Enhanced.sgmodule`

## 来源

- 类型：上游本地化
- 上游：`Biliverse/Enhanced`
- 上游模块（原链接）：https://github.com/Biliverse/Enhanced/releases/latest/download/Biliverse.Enhanced.sgmodule
- 上游脚本：https://github.com/Biliverse/Enhanced/releases/download/v0.6.4/request.bundle.js
- 上游脚本：https://github.com/Biliverse/Enhanced/releases/download/v0.6.4/response.bundle.js
- 上游脚本：https://github.com/NSNanoCat/PreferencePanes/releases/latest/download/api.js
- 上游脚本：https://biliverse.github.io/settings/bridge.mjs
- 上游脚本：https://biliverse.github.io/settings/home.json
- 上游脚本：https://biliverse.github.io/settings/theme.css
- 上游脚本：https://github.com/Biliverse/Enhanced/releases/download/v0.6.4/Biliverse.Enhanced.PreferencePanes.json
- 上游脚本：https://github.com/NSNanoCat/PreferencePanes/releases/latest/download/home.html
- 上游版本：0.6.4（tag `v0.6.4`）
- 上游模块原件 sha256：`e9448f5cba4627b01b090cb5ffbf97ac55a67a5f6fea8dfa6e32e2f8717d1bd6`（9460 B）

### 链接怎么走

- 根目录 `Biliverse.Enhanced.sgmodule` 的 `script-path` → 根目录脚本（本仓地址）
- `上游/原版-Biliverse.Enhanced.sgmodule` 的 `script-path` → `上游/原版-<脚本>`（本仓地址，便于整份对照）
- 每天的工作流按本节记录的原链接抓取、比对 sha256

## 维护记录

- 自动生成，改动来自上游或 `tools/sync_upstream_modules.py`
