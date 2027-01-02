<h1 align="center">DNS 分流</h1>

<h4 align="center">把「哪些域名用哪个 DNS 解析」收进一个模块，改 DNS 不再动主配置文件</h4>

## 功能

1. **国内域名集 → 国内加密 DNS（DoH）**：`ChinaDomains.dset`（含 `.cn`）全部走阿里 + 腾讯 DoH，解析加密、防运营商篡改，只对直连流量和 IP 规则评估生效。
2. **局域网 / 路由器 / 内网域名 → 系统 DNS**：`*.lan`、`miwifi.com`、`tplogin.cn`、华硕/TP 路由域名等交回系统解析，不受 `dns-server` 影响。
3. **苹果 / 微软直连服务域 → 国内 DoH**：与 Egern 配置里 Apple、Microsoft 走 CN-DOH 的处理一致。
4. **Fake-IP 真实 IP 白名单扩充**：`[General] always-real-ip = %APPEND% ...`，补入 NTP/时间域、苹果推送、各家连通性探测域名，避免 Fake-IP 下时间同步、系统连通性检测拿到假 IP。

## 工作原理

- Surge 对走代理的流量默认**远端解析**（由代理服务器解析域名），所以本模块只影响直连流量与 IP 类规则（GEOIP、IP-CIDR）的判定。
- 模块里的 `[Host]` 行会插入到主配置 `[Host]` 段**最前面**，`[Host]` 自上而下先命中先生效：因此本模块的条目天然压过主配置里的同名条目，改路由只改模块。
- `DOMAIN-SET:URL = server:...` / `RULE-SET:URL = server:...` 直接引用规则集 URL，与 `[Rule]` 里同一 URL 共享下载与更新间隔，不用重复维护域名清单。

## 安装

1. 打开 Surge → 模块 → 安装新模块… → 粘贴：

   ```
   https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-DNS%E5%88%86%E6%B5%81/DNS%E5%88%86%E6%B5%81.sgmodule
   ```

2. 安装后在模块列表启用「DNS 分流」。

## 更新 / 维护

- 更新模块本体：Surge → 模块 → 左滑本模块 → 更新。
- **增删改 DNS 分流条目：直接改本 `DNS分流.sgmodule` 里的 `[Host]` 行**（改完提交推送，Surge 里左滑更新即可），主配置文件无需改动。
- 新增「某规则集 → 某 DNS」：照抄一行 `RULE-SET:URL = server:...` 即可。

## 说明

- 类型：自研（参照 Egern 官方配置文档的 DNS 分流思路，按 Surge 的 `[Host] server:` 机制落地）。
- 主配置文件 `[Host]` 段原有 `*.lan / *.local / miwifi.com` 等条目与模块重复，先命中先生效，行为不变；确认无影响后可在主配置里删掉，彻底交给模块管理。
