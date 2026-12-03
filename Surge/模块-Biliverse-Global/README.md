# 哔哩哔哩区域解锁

## 说明

哔哩哔哩区域解锁：番剧、影视、直播。

## 文件

- `BiliBili.Global.boxjs.json`
- `Biliverse.Global.sgmodule`
- `global-request.js`
- `global-response.js`
- `上游/` —— 上游原件与副本：
- `原版-BiliBili.Global.boxjs.json`
- `原版-BiliBili.Global.sgmodule`
- `原版-request.js`
- `原版-response.js`

## 安装

- Surge：`https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-Biliverse-Global/Biliverse.Global.sgmodule`

## 来源

- 类型：上游本地化
- 上游：`Biliverse/Global`
- 上游模块（原链接）：https://github.com/Biliverse/Global/releases/latest/download/BiliBili.Global.sgmodule
- 上游脚本：https://github.com/Biliverse/Global/releases/download/v0.9.3/request.bundle.js
- 上游脚本：https://github.com/Biliverse/Global/releases/download/v0.9.3/response.bundle.js
- 上游脚本：https://github.com/Biliverse/Global/releases/download/v0.9.3/BiliBili.Global.boxjs.json
- 上游版本：0.9.3（tag `v0.9.3`）
- 上游模块原件 sha256：`302ca1a45c70e2b6e95598c4152909fdf8599c160aaa28362885ae4d7780d0d8`（12161 B）

### 链接怎么走

- 根目录 `Biliverse.Global.sgmodule` 的 `script-path` → 根目录脚本（本仓地址）
- `上游/原版-BiliBili.Global.sgmodule` 的 `script-path` → `上游/原版-<脚本>`（本仓地址，便于整份对照）
- 每天的工作流按本节记录的原链接抓取、比对 sha256

## 维护记录

- 自动生成，改动来自上游或 `tools/sync_upstream_modules.py`
