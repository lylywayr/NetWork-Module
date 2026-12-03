# Sub-Store 订阅管理（Surge 正式版参数设置）

## 说明

Sub-Store 订阅管理（Surge 正式版参数设置）。

## 文件

- `SubStore.sgmodule`
- `substore-cron-sync-artifacts.min.js`
- `substore-sub-store-0.min.js`
- `substore-sub-store-1.min.js`
- `上游/` —— 上游原件与副本：
- `原版-Surge-Beta.sgmodule`
- `原版-cron-sync-artifacts.min.js`
- `原版-sub-store-0.min.js`
- `原版-sub-store-1.min.js`

## 安装

- Surge：`https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-SubStore/SubStore.sgmodule`

## 来源

- 类型：上游本地化
- 上游：`sub-store-org/Sub-Store`
- 上游模块（原链接）：https://raw.githubusercontent.com/sub-store-org/Sub-Store/master/config/Surge-Beta.sgmodule
- 上游脚本：https://github.com/sub-store-org/Sub-Store/releases/latest/download/cron-sync-artifacts.min.js
- 上游脚本：https://github.com/sub-store-org/Sub-Store/releases/latest/download/sub-store-0.min.js
- 上游脚本：https://github.com/sub-store-org/Sub-Store/releases/latest/download/sub-store-1.min.js
- 上游版本：6ff56ca7（tag `-`）
- 上游模块原件 sha256：`6ff56ca7d99817dbf3c7bc45c3007865b3210fafa02a7dd5c07f8304e8db20ed`（3543 B）

### 链接怎么走

- 根目录 `SubStore.sgmodule` 的 `script-path` → 根目录脚本（本仓地址）
- `上游/原版-Surge-Beta.sgmodule` 的 `script-path` → `上游/原版-<脚本>`（本仓地址，便于整份对照）
- 每天的工作流按本节记录的原链接抓取、比对 sha256

## 维护记录

- 自动生成，改动来自上游或 `tools/sync_upstream_modules.py`
