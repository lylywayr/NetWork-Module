# 节点重命名

## 说明
这是 `Sub-Store` 的节点重命名脚本目录。

目录内保留脚本本体和说明文档，便于后续继续拉取上游更新并按当前仓库结构维护。

## 使用方法
- 在 `Sub-Store` 的脚本操作中引用 `SubStore-ReName.js`。
- 通过 URL 片段传参，例如 `#name=机场&flag=1&jdqcyg=1&xy=1`。
- 具体参数说明以脚本头部注释为准。

## IP 协议版本标注（xy）

`xy=1` 时在地区名后插入 `V6` 或 `V4`，例如 `良心云 香港 V6 01`。

### 数据来源：Sub-Store 原生的「域名解析」操作

Sub-Store 的 **Resolve Domain Operator（域名解析）** 在解析成功时会写这些字段：

```js
p._resolved_ips = results[id];   // 解析结果
p._domain       = p.server;      // 原域名
p.server        = ip;            // 替换成 IP
p.resolved      = true;
p[`_${type}`]   = p.server;      // _IPv4 或 _IPv6
```

本脚本直接读这两个字段，**纯静态、不联网**，因此 `operator` 保持同步，
不会破坏组合订阅。

### 配置方法

在该订阅的「节点操作」里，按顺序加两条：

1. **域名解析** —— 类型选 `IPv6`（解析服务商任意）
2. **脚本** —— 本脚本，参数 `xy=1`

效果：

- 域名有 AAAA 的节点 → 被盖上 `_IPv6` → 标注 `V6`
- 域名只有 A 或解析失败 → 不会被改 → 标注 `V4`

### 参数

| 参数 | 说明 |
|---|---|
| `xy=1` | 启用标注 |
| `xysv=1` | 保留「域名解析」替换后的 IP，不还原 server |

**默认会还原 server**：因为本脚本只为标注而来，把 CDN 域名钉死成单个 IP
会破坏优选线路。除非你确实想要 IP 直连，否则不要加 `xysv=1`。

### 判定顺序

1. `node._IPv6` 存在 → V6
2. `node._IPv4` 存在 → V4
3. `server` 是 IPv6 字面量 → V6
4. 节点字段 `ipv6=true` / `ip-version=ipv6` → V6
5. 原名含 `V6` / `IPv6` → V6
6. 以上都不成立 → V4

## 上游模块地址
- `Sub-Store/SubStore-ReName/`
- `Sub-Store/Scripts/`

## 上游脚本地址
- 仓库原始路径：`Sub-Store/SubStore-ReName/SubStore-ReName.js`
- 仓库旧路径：`Sub-Store/Scripts/SubStore-ReName.js`

## 版本说明
- 当前版本 `4.8.0`（2026-11-30）：新增 `xy` 参数，基于原生「域名解析」字段，同步实现。
- `4.7.0`（2026-11-23）及更早已归档，旧版本 `4.3` 未再单独保留，避免重复维护。

## 来源
- 类型：自研
