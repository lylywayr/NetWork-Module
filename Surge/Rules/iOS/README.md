# iOS 可用版规则清单

## 架构

以**公开权威源优先**：先取 `v2fly/domain-list-community` 的 geosite 分类（社区维护、每日更新，
`include:` 会递归展开），再用 Rabbit-Spec、Loyalsoldier 等聚合源补 geosite 缺失的 IP 段与冷门域名，
最后在本仓库内做完全去重、后缀收敛，并剔除 macOS 专有的 `PROCESS-NAME`（Surge iOS 看不到进程，这类规则永不命中）。

构建脚本 `tools/build_ios_rules.py`，由 `.github/workflows/sync-ios-rules.yml` 每天 UTC 19:20 自动运行。两道护栏：

- 上游返回 Forbidden / 空内容 / HTML 错误页时保留旧文件
- 新结果不足旧文件一半时放弃覆盖（防上游异常导致清单被写坏）

国内直连以 `GEOIP,CN`（库：Hackl0us/GeoIP2-CN）+ 国内 ASN 为主，另保留 `ChinaDomains.dset`（国内域名集）与
`ChinaCIDR.list`（国内 IP 段）作规则兜底，配置仍引用。

## 清单

| 文件 | 说明 |
| --- | --- |
| `AIGC.list` | 智能助理 |
| `ASN-CN.list` | 国内直连（ASN 判定） |
| `Apple.list` | 苹果服务 |
| `BiliBili.list` | 哔哩哔哩 |
| `ChinaCIDR.list` | 国内 IP 段（直连兜底） |
| `ChinaDomains.dset` | 国内直连域名集（DOMAIN-SET） |
| `Game.list` | 游戏源清单（供拆分） |
| `GameCN.dset` | 国内游戏（直连，Rule 引用此文件） |
| `GameCN.list` | 国内游戏（拆分产物） |
| `GameIntl.list` | 游戏平台 |
| `Gemini.list` | 谷歌服务 |
| `GitHub.list` | 代码仓库 |
| `GlobalMedia.list` | 境外媒体 |
| `Google.list` | 谷歌服务 |
| `Microsoft.list` | 微软服务 |
| `Netflix.list` | 奈飞影厅 |
| `Telegram.list` | 电报信息 |
| `TikTok.list` | 抖音国际 |
| `Twitter.list` | 推特 / X |
| `YouTube.list` | 油管影音 |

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
- 2027-01-02：`AIGC.list` 增补国内厂商国际站（qwen.ai / qwenlm.ai / z.ai，锁国区走海外 AI 组），生成器加「国内 AI 域名不得混入 AIGC」校验；README 补回 `ChinaCIDR.list`、`ChinaDomains.dset` 条目。
