# Stash 配置（Profiles）

## 说明

- `Stash-CN.public.yaml`：本机 `Stash-CN.yaml` 的脱敏公开版（2027-01-01 由 `Surge-CN.conf` 适配）。
  节点账密、UUID、reality 公钥、WireGuard 密钥、Tailscale auth-key、订阅地址、MTProto secret、
  MITM 证书与密码、节点服务器域名全部替换为 `<REDACTED>` / `<REDACTED-HOST>` 占位符。
- 完整可用版只在本机维护（iCloud Drive），**不要把凭据提交到仓库**。

## 适配对照（Surge-CN.conf → Stash-CN.yaml）

| Surge | Stash | 说明 |
| --- | --- | --- |
| `[General]` `ipv6` | 顶层 `ipv6` | — |
| `dns-server` | `dns.nameserver` | `223.5.5.5`、`119.29.29.29` 原样 |
| `[Host]` `server:system` | `dns.nameserver-policy` | `*.lan`/`*.local`/`*.home`/`*.bogon`/`miwifi.com` → `system` |
| `always-real-ip` | `dns.fake-ip-filter` | 同一份域名列表 |
| `skip-proxy` | `rules` 顶部 `DIRECT` | 网段→`IP-CIDR(6),…,no-resolve`，域名→`DOMAIN`/`DOMAIN-SUFFIX` |
| `test-timeout` / `proxy-test-url` | 节点与订阅的 `benchmark-timeout` / `benchmark-url` | 8 秒、`connect.rom.miui.com` |
| `[Proxy]` ss / vless / snell / trojan / https / http | `proxies` | `tfo`、`ip-version` Stash 无对应，省略；`https` → `type: http` + `tls: true` |
| `underlying-proxy` | `dialer-proxy` | `mitmhub` → `回家专线` |
| `[Tailscale CB09DA0C]`（interactive-login） | `type: tailscale` 不写 `auth-key` | 首次在 Stash 节点菜单 → Tailscale 页面交互登录 |
| `[Tailscale WORK01]`（auth-key） | `type: tailscale` + `auth-key` | `auto-add-magic-dns-rule=false` → `auto-route-disabled: true` |
| `[WireGuard WG-Home]` | `type: wireguard` | `endpoint` → `server`/`port`，`self-ip`/`self-ip-v6` → `ip`/`ipv6`，`mtu`、`keepalive` 原样 |
| `[Proxy Group]` `select` | `type: select` | `icon-url` → `icon`；`category` 无对应 |
| `subnet` 组 | `type: select` + `ssid-policy` | `SSID:Xiaomi_619F` → `Xiaomi_619F: DIRECT`，`default` → `回家专线` |
| `policy-path`（我的节点 / 优选加速） | `proxy-providers` + `use` | 我的节点：Sub-Store 按 UA 选格式，加 `User-Agent: Stash`；优选加速：只在 `mihomo` UA 下返回 Clash YAML，加 `User-Agent: mihomo` |
| `smart` 组（include-other-group + policy-regex-filter） | `type: smart` + `use: 我的节点订阅` + `filter` | 过滤正则原样 |
| `[Rule]` `RULE-SET`（本仓 iOS 清单） | `rule-providers` + `RULE-SET` | 一条清单一个 `Stash/Rules/<名称>.list`：纯域名→`domain`、纯 IP→`ipcidr`、混合→`classical`（官方 support 内容 = 任意规则类型，域名+IP 可同集，不拆） |
| `RULE-SET` AWAvenue | `AWAvenue-Ads`（domain / yaml） | 用上游官方 Clash 域名版；Surge 版里的 13 条 IP-CIDR、4 条 DOMAIN-KEYWORD 不在域名版里 |
| `RULE-SET,LAN` / `RULE-SET,SYSTEM` | 展开为 `rules` 条目 | 内容取 Surge 手册当前内置清单（LAN 14 条、SYSTEM 20 条） |
| `PROTOCOL,MTProto` | `PROTOCOL,MTPROTO` | Stash 协议名大写 |
| `FINAL,…,dns-failed` | `MATCH,…` | Stash 没有 `dns-failed` 选项 |
| `[MTProto]` | `mtproto` | `interface=127.0.0.1` 无对应：Stash 同时监听回环和局域网（看 App「允许外部访问」） |
| `[MITM]` `ca-p12` / `ca-passphrase` | `http.ca` / `http.ca-passphrase` | 同一张 CA（设备已信任）；`mitm: []` 留空，模块没搬所以暂无主机 |
| `[Script]` | — | 本机主配置里 3 行全部被注释，无生效脚本 |
| `.sgmodule` 模块（33 个启用） | **未适配** | 按当次要求先不搬；以后要搬：脚本 → `script-providers` + `http.script` / `cron.script`，重写 → `http.url-rewrite`，MITM 主机 → `http.mitm` |

## 使用

1. 本机完整版 `Stash-CN.yaml` 放到 iCloud Drive / 文件，Stash → 配置 → 从文件导入。
2. 首次使用：`TS-Home` 节点菜单 → Tailscale 页面完成登录；`TS-Work` 已带 auth-key。
3. 规则集全部在线拉取（`raw.githubusercontent.com`，`interval: 86400`）。
4. 没有搬模块，所以没有 MitM 主机与脚本；需要时把模块 hostname 加进 `http.mitm`。

## 维护记录

- 2027-01-01：首次适配（对应 Surge-CN.conf 2027-01-01 版：11 节、26 个策略组、26 条规则）。
  **同源**：Surge 配置改了以后要手动同步本文件。

- 2027-01-01（同日修订）：规则集改为「一清单一个 rule-provider」（混合清单走 `classical`，不再拆 domain/ip/misc 三个文件）；rule-providers 34 → 16。
