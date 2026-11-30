# iOS 可用版规则清单

## 架构

以**公开权威源优先**：先取 `v2fly/domain-list-community` 的 geosite 分类（社区维护、每日更新，
`include:` 会递归展开），再用 Rabbit-Spec、Loyalsoldier 等聚合源补 geosite 缺失的 IP 段与冷门域名，
最后在本仓库内做完全去重、后缀收敛，并剔除 macOS 专有的 `PROCESS-NAME`（Surge iOS 看不到进程，这类规则永不命中）。

构建脚本 `tools/build_ios_rules.py`，由 `.github/workflows/sync-ios-rules.yml` 每天 UTC 19:20 自动运行。两道护栏：

- 上游返回 Forbidden / 空内容 / HTML 错误页时保留旧文件
- 新结果不足旧文件一半时放弃覆盖（防上游异常导致清单被写坏）

**国内判定不再使用域名或 IP 清单**，全部交给 `GEOIP,CN`（库：Hackl0us/GeoIP2-CN）。因此本目录不含
`ChinaDomains.dset`、`ChinaCIDR.list`、`Proxy.list`。

## 清单

| 文件 | 上游来源 | 用途 |
| --- | --- | --- |
| `AIGC.list` | v2fly geosite + Rabbit-Spec | 智能助理 |
| `Apple.list` | v2fly geosite + Loyalsoldier + Rabbit-Spec | 苹果服务 |
| `Telegram.list` | v2fly geosite + SukkaW | 电报信息 |
| `YouTube.list` | v2fly geosite + Rabbit-Spec | 油管影音 |
| `Netflix.list` | v2fly geosite + Rabbit-Spec | 奈飞影厅 |
| `BiliBili.list` | v2fly geosite + Rabbit-Spec | 哔哩哔哩 |
| `TikTok.list` | v2fly geosite | 抖音国际 |
| `Google.list` | v2fly geosite + Loyalsoldier + Rabbit-Spec | 谷歌服务 |
| `Gemini.list` | v2fly geosite | 谷歌服务 |
| `GitHub.list` | v2fly geosite | 代码仓库 |
| `Microsoft.list` | v2fly geosite + Loyalsoldier | 微软服务 |
| `Game.list` | v2fly geosite + Rabbit-Spec | 游戏源清单（供拆分） |
| `GameCN.list` | 由 `Game.list` 按落地归属拆分 | 国内游戏（直连） |
| `GameCN.dset` | 由 `GameCN.list` 转 DOMAIN-SET | 国内游戏（直连，Rule 实际引用） |
| `GameIntl.list` | 由 `Game.list` 按落地归属拆分 | 游戏平台 |
| `GlobalMedia.list` | v2fly geosite + Rabbit-Spec | 境外媒体 |

剔除数量随上游变动，实际值以每个文件头部 `# TOTAL:` 为准。

## 引用

```ini
RULE-SET,https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/Rules/iOS/Google.list,谷歌服务,no-resolve
DOMAIN-SET,https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/Rules/iOS/GameCN.dset,DIRECT
```

纯域名清单一律带 `no-resolve`：域名命中即出结果，不会为了匹配清单里的 IP 子规则去发起 DNS。
`RULE-SET,LAN` / `RULE-SET,SYSTEM` 例外——它们不能加 `no-resolve`，否则本地主机名
（`router.miwifi.com` 之类）解析不成私网 IP 就命中不了，会漏到兜底走代理。

## 游戏清单拆分

`GameCN.list` / `GameIntl.list` 由 `tools/split_game_rules.py` 生成：逐条走 DoH（doh.pub / alidns）解析，
任一 A 记录落在国内 IP 段或域名本身是 `.cn` 的归入 CN（直连），其余归入 Intl（游戏平台）。
**上游更新后需手动重跑一次**，两份文件一起提交。

## 维护记录

- 2026-11-27：建立目录，15 份清单完成首次同步，合计剔除 32 条 macOS 专有规则。
- 2026-11-27：`Telegram.list` 换源到 blackmatrix7 —— 原 Rabbit 版只有 14 条 IP 段、零域名，iOS 上 `telegram.org` 这类域名走不到电报信息组；换源后 25 条域名 + 10 条 IP 段。
- 2026-11-29：新增 `DisneyPlus.list`、`PayPal.list`（Rabbit 原版镜像）。
- 2026-11-30：`build_ios_rules.py` 改为一律以 geosite 为主源。
- 2026-12-01：删除 `Proxy.list`、`ChinaDomains.dset`、`ChinaCIDR.list`，国内/被墙判定全部交给 `GEOIP,CN`；配套删除 `ChinaMedia.list`、`DisneyPlus.list`、`PayPal.list`（Rule 未引用）与旧脚本 `sync_ios_rules.py`。
