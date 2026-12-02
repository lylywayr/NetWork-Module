# 上游来源：iRingo · WeatherKit

- 类型：上游本地化
- 上游模块：https://github.com/NSRingo/WeatherKit/releases/latest/download/iRingo.WeatherKit.sgmodule
- 上游版本：3.3.2
- 上游日期：2026-08-29 08:12:58
- 本地化方式：脚本地址由 `releases/download/<tag>/` 改为本仓 raw，逻辑未改

## 脚本校验

| 文件 | sha256 | 大小 |
| --- | --- | --- |
| `request.bundle.js` | `da05af299dd2172e1c25a2bff349cdda268114ee7fc43340cc48da29c76ea033` | 180133 |
| `response.bundle.js` | `ce1db90d77c44fce972db0c2e319845fc1d6a276d41d772c0294882e59d7f999` | 286476 |

对应上游快照见 `原版-*.sgmodule`；脚本不存副本，用上表 sha256 与上游比对。

## 自动同步

`tools/sync_upstream_modules.py` 每日跟随上游发布：模块本体变化时重下脚本、重写地址并更新本文件。
