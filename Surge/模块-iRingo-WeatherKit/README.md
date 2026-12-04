# 恢复中国大陆的 Apple 天气（WeatherKit）数据

## 说明

恢复中国大陆的 Apple 天气（WeatherKit）数据。

## 文件

- `iRingo.WeatherKit.sgmodule`
- `weatherkit-request.js`
- `weatherkit-response.js`
- `上游/` —— 上游原件与副本：
- `原版-iRingo.WeatherKit.sgmodule`
- `原版-request.js`
- `原版-response.js`

## 安装

- Surge：`https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-iRingo-WeatherKit/iRingo.WeatherKit.sgmodule`

## 来源

- 类型：上游本地化
- 上游：`NSRingo/WeatherKit`
- 上游模块（原链接）：https://github.com/NSRingo/WeatherKit/releases/latest/download/iRingo.WeatherKit.sgmodule
- 上游脚本：https://github.com/NSRingo/WeatherKit/releases/download/v3.3.2/request.bundle.js
- 上游脚本：https://github.com/NSRingo/WeatherKit/releases/download/v3.3.2/response.bundle.js
- 上游版本：3.3.2（tag `?`）
- 上游模块原件 sha256：`001df3e8c5a8a890d63bec76244fe312299e3b0ec47b02f7a812af1a694ba89e`（9010 B）

### 链接怎么走

- 根目录 `iRingo.WeatherKit.sgmodule` 的 `script-path` → 根目录脚本（本仓地址）
- `上游/原版-iRingo.WeatherKit.sgmodule` 的 `script-path` → `上游/原版-<脚本>`（本仓地址，便于整份对照）
- 每天的工作流按本节记录的原链接抓取、比对 sha256

## 维护记录

- 自动生成，改动来自上游或 `tools/sync_upstream_modules.py`
