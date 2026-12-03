# 哔哩哔哩分享链接净化与跳转修复

## 说明

哔哩哔哩分享链接净化与跳转修复。

## 文件

- `BiliBili.Redirect.boxjs.json`
- `Biliverse.Redirect.sgmodule`
- `redirect-request.js`
- `上游/` —— 上游原件与副本：
- `原版-BiliBili.Redirect.boxjs.json`
- `原版-BiliBili.Redirect.sgmodule`
- `原版-request.js`

## 安装

- Surge：`https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-Biliverse-Redirect/Biliverse.Redirect.sgmodule`

## 来源

- 类型：上游本地化
- 上游：`Biliverse/Redirect`
- 上游模块（原链接）：https://github.com/Biliverse/Redirect/releases/latest/download/BiliBili.Redirect.sgmodule
- 上游脚本：https://github.com/Biliverse/Redirect/releases/download/v0.2.25/request.bundle.js
- 上游脚本：https://github.com/Biliverse/Redirect/releases/download/v0.2.25/BiliBili.Redirect.boxjs.json
- 上游版本：0.2.25（tag `v0.2.25`）
- 上游模块原件 sha256：`403a8c89fa1dee015825e326db1108b1af8a3d43d2f271d35d6a31c652ee852e`（10484 B）

### 链接怎么走

- 根目录 `Biliverse.Redirect.sgmodule` 的 `script-path` → 根目录脚本（本仓地址）
- `上游/原版-BiliBili.Redirect.sgmodule` 的 `script-path` → `上游/原版-<脚本>`（本仓地址，便于整份对照）
- 每天的工作流按本节记录的原链接抓取、比对 sha256

## 维护记录

- 自动生成，改动来自上游或 `tools/sync_upstream_modules.py`
