# BiliBili · 哔哩哔哩每日等级任务与 Cookie 抓取

## 说明

哔哩哔哩每日等级任务与 Cookie 抓取。

上游把脚本挂在 `releases/download/<tag>/` 上，改版即 404，模块更新检查会失败。
本仓把模块本体、脚本、资产全部收进来，安装入口固定指向本仓。

## 文件

- `BiliBiliDailyBonus.sgmodule`
- `bilibili-BiliBiliDailyBonus.js`
- `上游/` —— 上游原件与 `SOURCE.md`（版本、sha256）

## 安装

- Surge：`https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-B%E7%AB%99%E6%AF%8F%E6%97%A5%E4%BB%BB%E5%8A%A1/BiliBiliDailyBonus.sgmodule`

## 来源

- 类型：上游本地化
- 上游：`ClydeTime/BiliBili`
- 同步：`tools/sync_upstream_modules.py` 每日比对上游，有更新就重新本地化

## 维护记录

- 自动生成，改动来自上游或 `tools/sync_upstream_modules.py`
