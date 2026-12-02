# 蛋蛋不语 解锁

## 说明

解锁蛋蛋不语的 VIP 显示。纯 jq 响应改写，不加载任何外部 JS，不依赖上游脚本存活。

改动的是后端 `profiles` 接口响应，注入三个字段：

- `vip_status: true`
- `vip_level: 9`
- `vip_expire_at: "2099-09-19T22:21:06.147807+00:00"`

`username` / `avatar_url` 不动，保留自己的昵称和头像。`vip_level` 参考上游实现选的 9（最高档），如果 App 某处权益判断异常，把 9 改成 3 即可（curtinp118 原版用的是 3）。

覆盖两条接口：

- `http://38.76.202.248:8000/...profiles...` 旧接口，明文 HTTP + 非标端口，服务仍在线（直连不通，走代理能拿到 401）
- `https://supabase.opengl.top/rest/v1/profiles` 新接口，Supabase PostgREST，需要 MITM

PostgREST 在带 `Accept: application/vnd.pgrst.object+json` 时返回单对象，不带时返回数组，jq 两种形态都处理了。

## 文件

- `蛋蛋不语解锁.sgmodule`
- `上游/原版-DanDan_VIP-BOBOLAOSHIV.sgmodule` — 上游快照（只覆盖旧接口）
- `上游/原版-dandanvip_unlock-curtinp118.js` — 上游快照（双接口 JS 版）

## 安装

- Surge：导入 `https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E8%9B%8B%E8%9B%8B%E4%B8%8D%E8%AF%AD%E8%A7%A3%E9%94%81/%E8%9B%8B%E8%9B%8B%E4%B8%8D%E8%AF%AD%E8%A7%A3%E9%94%81.sgmodule`
- 深链：`surge:///install-module?url=https%3A%2F%2Fraw.githubusercontent.com%2Flylywayr%2FNetWork-Module%2Fmain%2FSurge%2F%25E6%25A8%25A1%25E5%259D%2597-%25E8%259B%258B%25E8%259B%258B%25E4%25B8%258D%25E8%25AF%25AD%25E8%25A7%25A3%25E9%2594%2581%2F%25E8%259B%258B%25E8%259B%258B%25E4%25B8%258D%25E8%25AF%25AD%25E8%25A7%25A3%25E9%2594%2581.sgmodule`

## 使用注意

1. 需要开启 MITM 并信任 Surge 证书（新接口是 HTTPS）。
2. App 是 Flutter，退出进程再重开，否则读的是本地缓存。
3. 旧接口直连不通、必须走代理；如果规则里把 `38.76.202.248` 设成了 DIRECT，需改成走代理。
4. 装完如果 VIP 没变化，先确认 App 是否还在请求 `/rest/v1/profiles`——Surge 的请求日志里搜 `profiles`，看返回体是不是被改过。

## 参数

无。

## 来源

- 类型：二改
- curtinp118/Scripthub `scripts/dandanvip`（v1.1.0，双接口 JS 实现）
- BOBOLAOSHIV587/Rules `JS/DanDan_VIP`（Surge 模块，仅旧接口）
- wukris1106/egern-dandanvip（Egern 版，纯 jq 思路，字段名参考）

本仓库相对上游的改动：把 JS 改写为内联 jq，去掉对外部脚本的依赖；两条接口合进一个模块；MITM 合并为单行 `%APPEND%`。

## 维护记录

- 2026-11-30：新建，jq 已用数组/对象两种输入验证，Surge profile 校验 OK。
