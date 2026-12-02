# Enhanced · 哔哩哔哩增强模式

## 说明

哔哩哔哩增强模式：首页/分区/我的页自定义，功能增强。

上游把脚本挂在 `releases/download/<tag>/` 上，改版即 404，模块更新检查会失败。
本仓把模块本体、脚本、资产全部收进来，安装入口固定指向本仓。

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
- `上游/` —— 上游原件与 `SOURCE.md`（版本、sha256）

## 安装

- Surge：`https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-Biliverse-Enhanced/Biliverse.Enhanced.sgmodule`

## 来源

- 类型：上游本地化
- 上游：`Biliverse/Enhanced`
- 同步：`tools/sync_upstream_modules.py` 每日比对上游，有更新就重新本地化

## 维护记录

- 自动生成，改动来自上游或 `tools/sync_upstream_modules.py`
