# 节点重命名

## 说明
这是 `Sub-Store` 的节点重命名脚本目录。

目录内保留脚本本体和说明文档，便于后续继续拉取上游更新并按当前仓库结构维护。

## 使用方法
- 在 `Sub-Store` 的脚本操作中引用 `SubStore-ReName.js`。
- 通过 URL 片段传参，例如 `#name=机场&flag=1&jdqcyg=1`。
- 具体参数说明以脚本头部注释为准。

## IP 协议版本标注（xy）

`xy=1` 时在地区名后插入 `V6` 或 `V4`，例如 `良心云 香港 V6 01`。

判定顺序（命中即止）：

1. `server` 是 IPv6 字面量 → V6
2. 节点字段 `ipv6=true` 或 `ip-version=ipv6` → V6
3. 原始节点名含 `V6` / `IPv6` 字样 → V6
4. 查询 `server` 的 AAAA 记录，有则 V6，无则 V4

第 4 步走 DoH，默认依次尝试 `dns.alidns.com` → `doh.pub` → `dns.google`，
取第一个可用端点。结果按 server 缓存；并发 12、单次超时 1.2 秒、
整体预算 2.5 秒、最多探测 40 个 server（超出部分直接标 V4）。

> 之所以压得这么紧：Sub-Store 若通过 Surge 模块运行，脚本执行受 Surge 的超时限制，
> 长时间联网会被中断，表现为「订阅拉不到」。需要更精确时可改用 `xydns=0` 保守判断，
> 或把 `xy` 放到 NAS 上独立的 Sub-Store 里跑。

| 参数 | 说明 |
|---|---|
| `xy=1` | 启用标注 |
| `xydns=0` | 关闭第 4 步的 DNS 查询，只按前三项静态判断（更快） |
| `xydnsgc=<URL>` | 自定义 DoH 端点，默认 `https://dns.google/resolve` |

注意：第 4 步判断的是「server 域名是否有 IPv6 地址」，属于可达性推断，
不等于节点一定能转发 IPv6 流量。需要精确结论仍以实际探测为准。

## 上游模块地址
- `Sub-Store/SubStore-ReName/`
- `Sub-Store/Scripts/`

## 上游脚本地址
- 仓库原始路径：`Sub-Store/SubStore-ReName/SubStore-ReName.js`
- 仓库旧路径：`Sub-Store/Scripts/SubStore-ReName.js`

## 版本说明
- 当前版本 `4.8.0`（2026-11-30）：新增 `xy` / `xydns` / `xydnsgc` 参数。
- `4.7.0`（2026-11-23）及更早已归档，旧版本 `4.3` 未再单独保留，避免重复维护。

## 来源
- 类型：自研
