# WeatherKit · 恢复中国大陆的 Apple 天气（WeatherKit）数据

## 说明

恢复中国大陆的 Apple 天气（WeatherKit）数据。

上游把脚本挂在 `releases/download/<tag>/` 上，改版即 404，模块更新检查会失败。
本仓把模块本体、脚本、资产全部收进来，安装入口固定指向本仓。

## 文件

- `iRingo.WeatherKit.sgmodule`
- `weatherkit-request.js`
- `weatherkit-response.js`
- `上游/` —— 上游原件与 `SOURCE.md`（版本、sha256）

## 安装

- Surge：`https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-iRingo-WeatherKit/iRingo.WeatherKit.sgmodule`

## 来源

- 类型：上游本地化
- 上游：`NSRingo/WeatherKit`
- 同步：`tools/sync_upstream_modules.py` 每日比对上游，有更新就重新本地化

## 维护记录

- 自动生成，改动来自上游或 `tools/sync_upstream_modules.py`
