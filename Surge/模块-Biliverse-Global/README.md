# Global · 哔哩哔哩区域解锁

## 说明

哔哩哔哩区域解锁：番剧、影视、直播。

上游把脚本挂在 `releases/download/<tag>/` 上，改版即 404，模块更新检查会失败。
本仓把模块本体、脚本、资产全部收进来，安装入口固定指向本仓。

## 文件

- `BiliBili.Global.boxjs.json`
- `Biliverse.Global.sgmodule`
- `global-request.js`
- `global-response.js`
- `上游/` —— 上游原件与 `SOURCE.md`（版本、sha256）

## 安装

- Surge：`https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-Biliverse-Global/Biliverse.Global.sgmodule`

## 来源

- 类型：上游本地化
- 上游：`Biliverse/Global`
- 同步：`tools/sync_upstream_modules.py` 每日比对上游，有更新就重新本地化

## 维护记录

- 自动生成，改动来自上游或 `tools/sync_upstream_modules.py`
