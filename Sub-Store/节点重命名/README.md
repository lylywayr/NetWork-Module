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

判定顺序（命中即止，**纯静态、不联网**）：

1. `server` 是 IPv6 字面量 → V6
2. 节点字段 `ipv6=true` 或 `ip-version=ipv6` → V6
3. 原始节点名含 `V6` / `IPv6` 字样 → V6
4. 以上都不成立 → V4

### 为什么不做 DNS 实测

Sub-Store 的**组合订阅**处理链路不会 `await` 脚本返回的 Promise，
一旦 `operator` 变成 async，组合订阅就会拉取失败（单个订阅正常）。
因此 `operator` 必须保持同步、始终返回数组。

这也是本脚本不做 AAAA 探测的原因：探测必须 async，而 async 会破坏组合订阅。

如果确实需要按 AAAA 实测，只能走订阅侧方案（例如独立流程生成名单，
再让节点名携带 V6 标记），不能放进这个重命名脚本里。

## 上游模块地址
- `Sub-Store/SubStore-ReName/`
- `Sub-Store/Scripts/`

## 上游脚本地址
- 仓库原始路径：`Sub-Store/SubStore-ReName/SubStore-ReName.js`
- 仓库旧路径：`Sub-Store/Scripts/SubStore-ReName.js`

## 版本说明
- 当前版本 `4.8.0`（2026-11-30）：新增 `xy` 参数，纯静态判定。
- `4.7.0`（2026-11-23）及更早已归档，旧版本 `4.3` 未再单独保留，避免重复维护。

## 来源
- 类型：自研
