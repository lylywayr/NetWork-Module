# 小蚕霸王餐签到

## 说明
打开小蚕霸王餐 App 触发 RPC 请求自动抓参数，每天 08:00 自动签到。脚本来自 Sliverkiss。

## 文件
- `XiaocanCheckin.sgmodule` — 模块入口
- `gate.js` — 依赖脚本（已本地化到本目录）

## 安装
- Surge：导入 [XiaocanCheckin.sgmodule](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E5%B0%8F%E8%9A%95%E9%9C%B8%E7%8E%8B%E9%A4%90%E7%AD%BE%E5%88%B0/XiaocanCheckin.sgmodule)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E5%B0%8F%E8%9A%95%E9%9C%B8%E7%8E%8B%E9%A4%90%E7%AD%BE%E5%88%B0/XiaocanCheckin.sgmodule
```

## 参数
```text
cookie:true
```

cookie：是否抓取签到参数。抓到一次后可设为 false，脚本不再抓取、也不再弹通知

## 来源

- 类型：二改
- 上游：见下方原链接
- 上游模块（原链接）：（未记录，需手工补）
- 上游脚本：（无，模块不含脚本）
## 维护记录
- 2026-11-13：从 `Surge` 迁入并按 `AGENTS.md` 整理（依赖脚本本地化、链接改写、补中文 README）。

## 上游本地化
- 本模块引用的上游脚本已下载到本目录，`script-path` 指向本仓副本；清单与 sha256 见 `上游/SOURCE.md`。
