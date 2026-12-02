# 上游来源：Biliverse · Enhanced

- 类型：上游本地化
- 上游模块：https://github.com/Biliverse/Enhanced/releases/latest/download/Biliverse.Enhanced.sgmodule
- 上游版本：0.6.4
- 上游日期：2026-11-16 01:57:49
- 本地化方式：脚本地址由 `releases/download/<tag>/` 改为本仓 raw，逻辑未改

## 脚本校验

| 文件 | sha256 | 大小 |
| --- | --- | --- |
| `Biliverse.Enhanced.PreferencePanes.json` | `c2a52e91be335056009f1834157c1cda86537bffa2e28d329d6fdd40168f2bf5` | 8158 |
| `request.bundle.js` | `5b440fb492899ddbdc25846ad750af3cf8577b9bb1f497a0630ca32820b58ea4` | 149812 |
| `response.bundle.js` | `54cb339ebdaa3f1da03cb11e0baa0aaf4dd1464b561618a219001b80f4b61a29` | 165562 |

对应上游快照见 `原版-*.sgmodule`；脚本不存副本，用上表 sha256 与上游比对。

## 自动同步

`tools/sync_upstream_modules.py` 每日跟随上游发布：模块本体变化时重下脚本、重写地址并更新本文件。
