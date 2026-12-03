# 哔哩哔哩广告拦截（开屏、信息流、详情页）

## 说明

哔哩哔哩广告拦截（开屏、信息流、详情页）。

## 文件

- `BiliBili.ADBlock.boxjs.json`
- `Biliverse.ADBlock.sgmodule`
- `adblock-request.js`
- `adblock-response.js`
- `上游/` —— 上游原件与副本：
- `原版-BiliBili.ADBlock.boxjs.json`
- `原版-BiliBili.ADBlock.sgmodule`
- `原版-request.js`
- `原版-response.js`

## 安装

- Surge：`https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-Biliverse-ADBlock/Biliverse.ADBlock.sgmodule`

## 来源

- 类型：上游本地化
- 上游：`Biliverse/ADBlock`
- 上游模块（原链接）：https://github.com/Biliverse/ADBlock/releases/latest/download/BiliBili.ADBlock.sgmodule
- 上游脚本：https://github.com/Biliverse/ADBlock/releases/download/v0.7.5/request.bundle.js
- 上游脚本：https://github.com/Biliverse/ADBlock/releases/download/v0.7.5/response.bundle.js
- 上游脚本：https://github.com/Biliverse/ADBlock/releases/download/v0.7.5/BiliBili.ADBlock.boxjs.json
- 上游版本：0.7.5（tag `?`）
- 上游模块原件 sha256：`fd99a40673a9f7a02f16ae9ae754a8f88a31c863dbf5d825b4e0ef2818109d68`（33880 B）

### 链接怎么走

- 根目录 `Biliverse.ADBlock.sgmodule` 的 `script-path` → 根目录脚本（本仓地址）
- `上游/原版-BiliBili.ADBlock.sgmodule` 的 `script-path` → `上游/原版-<脚本>`（本仓地址，便于整份对照）
- 每天的工作流按本节记录的原链接抓取、比对 sha256

## 维护记录

- 自动生成，改动来自上游或 `tools/sync_upstream_modules.py`
