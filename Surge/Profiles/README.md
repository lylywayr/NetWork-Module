# Surge 配置快照

## 说明

`Surge-iOS.conf` 是从本机 `Surge-CN` 配置导出的**可分享版本**，用于备份与给别人参考，不含任何凭据。

从原配置里做的处理：

- **删掉自建节点**：`JP-REALITY`（vless-reality）、`JP-Snell`、`JP-Trojan` 三台，以及 `自建节点` 策略组
- **删掉 CF 优选**：`优选加速` 策略组（含带 token 的 `policy-path` 订阅地址）及其在所有组里的引用
- **删掉回家线路**：`回家线路` 组，连同配套的两条规则（`AND,((SUBNET,SSID:Xiaomi_619F),(IP-CIDR,192.168.31.0/24))` 与 `IP-CIDR,192.168.31.0/24`）及注释，个人 Wi-Fi 名一起清掉
- **删掉本机专属段**：`[MTProto]`（含 secret）、`[Tailscale]`、`[SSID Setting]`
- **脱敏**：`http-api` 密码替换为 `REDACTED`；`[MITM]` 只留 `hostname`，去掉 `ca-passphrase` 与 `ca-p12`
- **保留**：`[General]`、`[Proxy Group]`（剩 17 个组）、`[Rule]`、`[URL Rewrite]`、`[MITM]` 的域名列表

## 使用

直接导入前至少补两样：

1. `我的节点` 组的订阅地址（现在是 `sub.store` 的公共合集示例地址）
2. 自己的 MITM 证书（Surge 里重新生成即可）

`回家线路` 组和它配套的家里网段规则都已删除，不再包含个人 Wi-Fi 名称。

## 维护

- 本目录属于资源目录，不是模块，不进 `Surge/README.md` 的模块清单。
- 每次从设备导出新配置覆盖同名文件即可，路径不变。

## 托管与关联配置

`Surge-iOS.conf` 第一行是 `#!MANAGED-CONFIG <本文件 raw> interval=86400 strict=false`，所以它是一份**托管配置**：从 URL 安装后，Surge 会按 interval 自动拉取更新。

安装时 Surge 会问哪些段落保持与远程同步（默认 `[Rule]`、`[Proxy]`、`[Proxy Group]`），没勾选的段落会被复制到一份**本地关联配置**里，可以随意编辑：

- 想补回自建节点、CF 优选、回家线路：把 `[Proxy]`、`[Proxy Group]` 留在本地（取消同步），在本地层加回去
- 想补回 MITM 证书、MTProto：这两段本来就不在托管文件里，直接在本地层写
- `[Rule]` 建议保持同步；如果一定要加个人规则（比如回家网段），把 `[Rule]` 也留在本地
- 已经装成「完全托管」的，iOS 6.2+ 里点编辑会提示转换成关联配置，选转换即可

关联配置的本地层只存你的覆盖内容，远程基线继续自动更新。

## 图标

`icons/v9/` 是「双栈」节点组图标（108×108，Rabbit 地区原图 + 黑字白边 V6），供 `[Proxy Group]` 的 `双栈新国` 等四组使用。风格与 Rabbit-Spec 图标一致（圆角方块、白字），但带地区码，避免四组共用同一张图无法区分。
