# Stash 规则清单

## 说明

`Surge/Rules/iOS/` 同源转换版，供 Stash 配置的 `rule-providers` 在线引用（不要下载到本地用）。

Stash 官方建议规则集按 `behavior` 拆分（domain / ipcidr 有索引，classical 只能顺序匹配）：

| 后缀 | behavior | format | 内容 |
| --- | --- | --- | --- |
| `*.domain.list` | domain | text | `DOMAIN-SUFFIX,x` → `+.x`；`DOMAIN,x` → `x` |
| `*.ip.list` | ipcidr | text | `IP-CIDR` / `IP-CIDR6` → 纯 CIDR 一行一条 |
| `*.misc.list` | classical | text | `DOMAIN-KEYWORD`、`DOMAIN-WILDCARD`、`IP-ASN`、`USER-AGENT`、逻辑规则 |

转换细节：去掉 Surge 规则集行尾标注（`@cn`、`@ads @telemetry`）；已被 `DOMAIN-SUFFIX` 覆盖的 `DOMAIN` 丢弃；
源清单里损坏的规则行跳过（当前只有 `Telegram.list` 末尾 1 条残缺的 `OR,((ip-asn`）。
`DOMAIN-SET`（`.dset`）按 `.x` → `+.x`、裸域 → 精确域名转换。

生成：`python3 tools/build_stash_rules.py`（`--check` 只对比不写）。由 `.github/workflows/sync-stash-rules.yml`
每天 UTC 20:30 自动重跑。**同源，改一处要同步另一处**：要改内容请改 `Surge/Rules/iOS/` 或上游，
本目录由脚本重生成，不要手改。

## 清单

| 文件 | 用途 | 来源 | 更新方式 |
| --- | --- | --- | --- |
| `AIGC.domain.list` | 智能助理 · 域名（domain 行为） · 370 条 | `Surge/Rules/iOS/AIGC.list` | 自动（每日 UTC 20:30） |
| `AIGC.ip.list` | 智能助理 · IP 段（ipcidr 行为） · 7 条 | `Surge/Rules/iOS/AIGC.list` | 自动（每日 UTC 20:30） |
| `AIGC.misc.list` | 智能助理 · 其余规则（classical 行为） · 5 条 | `Surge/Rules/iOS/AIGC.list` | 自动（每日 UTC 20:30） |
| `ASN-CN.misc.list` | 国内直连（ASN） · 其余规则（classical 行为） · 5510 条 | `Surge/Rules/iOS/ASN-CN.list` | 自动（每日 UTC 20:30） |
| `Apple.domain.list` | 苹果服务 · 域名（domain 行为） · 1552 条 | `Surge/Rules/iOS/Apple.list` | 自动（每日 UTC 20:30） |
| `Apple.ip.list` | 苹果服务 · IP 段（ipcidr 行为） · 13 条 | `Surge/Rules/iOS/Apple.list` | 自动（每日 UTC 20:30） |
| `Apple.misc.list` | 苹果服务 · 其余规则（classical 行为） · 32 条 | `Surge/Rules/iOS/Apple.list` | 自动（每日 UTC 20:30） |
| `BiliBili.domain.list` | 哔哩哔哩 · 域名（domain 行为） · 120 条 | `Surge/Rules/iOS/BiliBili.list` | 自动（每日 UTC 20:30） |
| `BiliBili.ip.list` | 哔哩哔哩 · IP 段（ipcidr 行为） · 8 条 | `Surge/Rules/iOS/BiliBili.list` | 自动（每日 UTC 20:30） |
| `BiliBili.misc.list` | 哔哩哔哩 · 其余规则（classical 行为） · 4 条 | `Surge/Rules/iOS/BiliBili.list` | 自动（每日 UTC 20:30） |
| `ChinaCIDR.ip.list` | 国内直连（IPv4 CIDR） · IP 段（ipcidr 行为） · 7720 条 | `Surge/Rules/iOS/ChinaCIDR.list` | 自动（每日 UTC 20:30） |
| `ChinaDomains.domain.list` | 国内直连（域名） · 域名（domain 行为） · 110055 条 | `Surge/Rules/iOS/ChinaDomains.dset` | 自动（每日 UTC 20:30） |
| `Game.domain.list` | 游戏源清单（拆分用） · 域名（domain 行为） · 881 条 | `Surge/Rules/iOS/Game.list` | 自动（每日 UTC 20:30） |
| `GameCN.domain.list` | 国内游戏（直连） · 域名（domain 行为） · 35 条 | `Surge/Rules/iOS/GameCN.list` | 自动（每日 UTC 20:30） |
| `GameIntl.domain.list` | 游戏平台 · 域名（domain 行为） · 849 条 | `Surge/Rules/iOS/GameIntl.list` | 自动（每日 UTC 20:30） |
| `Gemini.domain.list` | 谷歌服务（Gemini） · 域名（domain 行为） · 24 条 | `Surge/Rules/iOS/Gemini.list` | 自动（每日 UTC 20:30） |
| `Gemini.misc.list` | 谷歌服务（Gemini） · 其余规则（classical 行为） · 3 条 | `Surge/Rules/iOS/Gemini.list` | 自动（每日 UTC 20:30） |
| `GitHub.domain.list` | 代码仓库 · 域名（domain 行为） · 58 条 | `Surge/Rules/iOS/GitHub.list` | 自动（每日 UTC 20:30） |
| `GitHub.misc.list` | 代码仓库 · 其余规则（classical 行为） · 1 条 | `Surge/Rules/iOS/GitHub.list` | 自动（每日 UTC 20:30） |
| `GlobalMedia.domain.list` | 境外媒体 · 域名（domain 行为） · 1147 条 | `Surge/Rules/iOS/GlobalMedia.list` | 自动（每日 UTC 20:30） |
| `GlobalMedia.ip.list` | 境外媒体 · IP 段（ipcidr 行为） · 1305 条 | `Surge/Rules/iOS/GlobalMedia.list` | 自动（每日 UTC 20:30） |
| `GlobalMedia.misc.list` | 境外媒体 · 其余规则（classical 行为） · 103 条 | `Surge/Rules/iOS/GlobalMedia.list` | 自动（每日 UTC 20:30） |
| `Google.domain.list` | 谷歌服务 · 域名（domain 行为） · 729 条 | `Surge/Rules/iOS/Google.list` | 自动（每日 UTC 20:30） |
| `Google.ip.list` | 谷歌服务 · IP 段（ipcidr 行为） · 2 条 | `Surge/Rules/iOS/Google.list` | 自动（每日 UTC 20:30） |
| `Google.misc.list` | 谷歌服务 · 其余规则（classical 行为） · 6 条 | `Surge/Rules/iOS/Google.list` | 自动（每日 UTC 20:30） |
| `Microsoft.domain.list` | 微软服务 · 域名（domain 行为） · 676 条 | `Surge/Rules/iOS/Microsoft.list` | 自动（每日 UTC 20:30） |
| `Microsoft.misc.list` | 微软服务 · 其余规则（classical 行为） · 7 条 | `Surge/Rules/iOS/Microsoft.list` | 自动（每日 UTC 20:30） |
| `Netflix.domain.list` | 奈飞影厅 · 域名（domain 行为） · 32 条 | `Surge/Rules/iOS/Netflix.list` | 自动（每日 UTC 20:30） |
| `Netflix.ip.list` | 奈飞影厅 · IP 段（ipcidr 行为） · 1591 条 | `Surge/Rules/iOS/Netflix.list` | 自动（每日 UTC 20:30） |
| `Netflix.misc.list` | 奈飞影厅 · 其余规则（classical 行为） · 5 条 | `Surge/Rules/iOS/Netflix.list` | 自动（每日 UTC 20:30） |
| `Telegram.domain.list` | 电报信息 · 域名（domain 行为） · 24 条 | `Surge/Rules/iOS/Telegram.list` | 自动（每日 UTC 20:30） |
| `Telegram.ip.list` | 电报信息 · IP 段（ipcidr 行为） · 10 条 | `Surge/Rules/iOS/Telegram.list` | 自动（每日 UTC 20:30） |
| `Telegram.misc.list` | 电报信息 · 其余规则（classical 行为） · 6 条 | `Surge/Rules/iOS/Telegram.list` | 自动（每日 UTC 20:30） |
| `TikTok.domain.list` | 抖音国际 · 域名（domain 行为） · 36 条 | `Surge/Rules/iOS/TikTok.list` | 自动（每日 UTC 20:30） |
| `TikTok.misc.list` | 抖音国际 · 其余规则（classical 行为） · 3 条 | `Surge/Rules/iOS/TikTok.list` | 自动（每日 UTC 20:30） |
| `Twitter.domain.list` | 推特 / X · 域名（domain 行为） · 30 条 | `Surge/Rules/iOS/Twitter.list` | 自动（每日 UTC 20:30） |
| `Twitter.ip.list` | 推特 / X · IP 段（ipcidr 行为） · 6 条 | `Surge/Rules/iOS/Twitter.list` | 自动（每日 UTC 20:30） |
| `Twitter.misc.list` | 推特 / X · 其余规则（classical 行为） · 1 条 | `Surge/Rules/iOS/Twitter.list` | 自动（每日 UTC 20:30） |
| `YouTube.domain.list` | 油管影音 · 域名（domain 行为） · 180 条 | `Surge/Rules/iOS/YouTube.list` | 自动（每日 UTC 20:30） |
| `YouTube.ip.list` | 油管影音 · IP 段（ipcidr 行为） · 3 条 | `Surge/Rules/iOS/YouTube.list` | 自动（每日 UTC 20:30） |
| `YouTube.misc.list` | 油管影音 · 其余规则（classical 行为） · 8 条 | `Surge/Rules/iOS/YouTube.list` | 自动（每日 UTC 20:30） |

## 引用示例

```yaml
rule-providers:
  Google-domain:
    behavior: domain
    format: text
    url: https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/Rules/Google.domain.list
    interval: 86400
  Google-misc:
    behavior: classical
    format: text
    url: https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/Rules/Google.misc.list
    interval: 86400
  ChinaCIDR:
    behavior: ipcidr
    format: text
    url: https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/Rules/ChinaCIDR.ip.list
    interval: 86400

rules:
  - RULE-SET,Google-domain,谷歌服务
  - RULE-SET,Google-misc,谷歌服务
  - RULE-SET,ChinaCIDR,DIRECT,no-resolve
```

一行式引用（rule-provider 已声明时）：

`RULE-SET,https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/Rules/Google.domain.list,谷歌服务`

## 维护记录

- 2027-01-01：首次生成，41 个文件（20 组清单：13 组本次 Stash 配置在用，其余同源备着）。来源 `Surge/Rules/iOS/`，转换脚本 `tools/build_stash_rules.py`。
