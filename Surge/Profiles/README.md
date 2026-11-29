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

## 关联配置（推荐用法）

`Surge-iOS.conf` 是干净的公共基线；个人内容（自建节点、CF 优选、回家线路、MITM 证书、MTProto、Tailscale）用本地关联配置补回来：

- 模板见 `Surge-Local.example.conf`，复制成 `Surge-Local.conf` 放在本机，填自己的值
- 每段用 `#!include <本仓 raw>` 引用基线，Surge 会跟着仓库更新；个人条目写在本文件里
- `[Rule]` 的个人规则必须放在 `#!include` 之前——基线的 `FINAL` 在 include 内容末尾，放后面会被截断
- 这份本地文件含凭据，**不要**提交到仓库

本目录里的 `*.example.conf` 只放占位符，可直接公开。
