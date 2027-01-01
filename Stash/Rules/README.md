# Stash 规则清单

## 说明

`Surge/Rules/iOS/` 同源转换版，供 Stash 配置的 `rule-providers` 在线引用（不要下载到本地用）。
**一个清单一个 `<名称>.list`**，`behavior` 按内容自动选（`tools/build_stash_rules.py`）：

| behavior | 什么时候用 | 文件写法 |
| --- | --- | --- |
| `domain` | 纯域名清单（只有 DOMAIN / DOMAIN-SUFFIX，或源是 `.dset`） | `DOMAIN-SUFFIX,x` → `+.x`；`DOMAIN,x` → `x` |
| `ipcidr` | 纯 IP 清单（只有 IP-CIDR / IP-CIDR6） | 只写 CIDR，一行一条 |
| `classical` | 其余混写清单 | 规则整行照抄（Stash 的 classical 支持「任意规则类型」，域名和 IP 可以放在同一个规则集里） |

- Stash 一个 rule-provider 只能声明一种 `behavior`；`classical` 的「支持内容」官方写的就是**任意规则类型**，
  所以混合清单不用拆——`DOMAIN-SUFFIX`、`IP-CIDR`、`IP-ASN`、`USER-AGENT`、逻辑规则都能写进同一个文本规则集。
- 纯域名 / 纯 IP 清单仍走 `domain` / `ipcidr`：官方文档标注这两种有索引（匹配性能「优秀」、内存「低」），
  `classical` 是顺序匹配（「一般 / 一般」，FAQ 也写「不建议使用大量 classical 类型的规则集」）。这是性能取舍，不是格式限制。
- 转换细节：去掉 Surge 规则集行尾标注（`@cn`、`@ads @telemetry`）；源清单里损坏的规则行跳过
  （当前只有 `Telegram.list` 末尾 1 条残缺的 `OR,((ip-asn`）。

生成：`python3 tools/build_stash_rules.py`（`--check` 只对比不写）。`.github/workflows/sync-stash-rules.yml`
每天 UTC 20:30 自动重跑。**同源，改一处要同步另一处**：要改内容请改 `Surge/Rules/iOS/` 或上游，
本目录由脚本重生成，不要手改。

## 清单

| 文件 | 用途 | behavior | 条数 | 来源 |
| --- | --- | --- | --- | --- |
| `AIGC.list` | 智能助理 | classical | 403 条 | `Surge/Rules/iOS/AIGC.list` |
| `ASN-CN.list` | 国内直连（ASN） | classical | 5510 条 | `Surge/Rules/iOS/ASN-CN.list` |
| `Apple.list` | 苹果服务 | classical | 1838 条 | `Surge/Rules/iOS/Apple.list` |
| `BiliBili.list` | 哔哩哔哩 | classical | 133 条 | `Surge/Rules/iOS/BiliBili.list` |
| `ChinaCIDR.list` | 国内直连（IPv4 CIDR） | ipcidr | 7720 条 | `Surge/Rules/iOS/ChinaCIDR.list` |
| `ChinaDomains.list` | 国内直连（域名） | domain | 110055 条 | `Surge/Rules/iOS/ChinaDomains.dset` |
| `Game.list` | 游戏源清单（拆分用） | domain | 881 条 | `Surge/Rules/iOS/Game.list` |
| `GameCN.list` | 国内游戏（直连） | domain | 35 条 | `Surge/Rules/iOS/GameCN.list` |
| `GameIntl.list` | 游戏平台 | domain | 849 条 | `Surge/Rules/iOS/GameIntl.list` |
| `Gemini.list` | 谷歌服务（Gemini） | classical | 27 条 | `Surge/Rules/iOS/Gemini.list` |
| `GitHub.list` | 代码仓库 | classical | 62 条 | `Surge/Rules/iOS/GitHub.list` |
| `GlobalMedia.list` | 境外媒体 | classical | 2595 条 | `Surge/Rules/iOS/GlobalMedia.list` |
| `Google.list` | 谷歌服务 | classical | 861 条 | `Surge/Rules/iOS/Google.list` |
| `Microsoft.list` | 微软服务 | classical | 744 条 | `Surge/Rules/iOS/Microsoft.list` |
| `Netflix.list` | 奈飞影厅 | classical | 1629 条 | `Surge/Rules/iOS/Netflix.list` |
| `Telegram.list` | 电报信息 | classical | 40 条 | `Surge/Rules/iOS/Telegram.list` |
| `TikTok.list` | 抖音国际 | classical | 40 条 | `Surge/Rules/iOS/TikTok.list` |
| `Twitter.list` | 推特 / X | classical | 37 条 | `Surge/Rules/iOS/Twitter.list` |
| `YouTube.list` | 油管影音 | classical | 192 条 | `Surge/Rules/iOS/YouTube.list` |

## 引用示例

```yaml
rule-providers:
  Google:
    behavior: classical
    format: text
    url: https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/Rules/Google.list
    interval: 86400
  ChinaDomains:
    behavior: domain
    format: text
    url: https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/Rules/ChinaDomains.list
    interval: 86400
  ChinaCIDR:
    behavior: ipcidr
    format: text
    url: https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/Rules/ChinaCIDR.list
    interval: 86400

rules:
  - RULE-SET,Google,谷歌服务
  - RULE-SET,ChinaDomains,DIRECT
  - RULE-SET,ChinaCIDR,DIRECT
```

## 维护记录

- 2027-01-01：首次生成（一清单一个文件，19 个）。同日改为按内容选 behavior（domain / ipcidr / classical 混写），
  不再把混合清单拆成 domain/ip/misc 三个文件——`classical` 官方支持任意规则类型，域名 + IP 可同集。
