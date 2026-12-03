# 上游来源：BodianMusic（波点音乐合集）

- 类型：二改（按功能拆分）
- 上游模块（**去广告 + 解锁会员的合集**）：
  https://raw.githubusercontent.com/thNylHx/Tools/main/Surge/loonlab/BodianMusic.sgmodule
  原版字节保存在 `原版-BodianMusic.sgmodule`（8415 B，sha256 `68d17e699327135f…`）
- 上游脚本：`https://raw.githubusercontent.com/WeiGiegie/666/main/bdyy.js`
  （本仓 `bdyy.js`，sha256 `9f1ed2a7f54bff17…`）

## 本仓怎么拆的

上游是一个合集，同时做去广告和解锁。本仓按功能拆成两个模块，便于单独开关：

| 上游部分 | 本仓位置 |
| --- | --- |
| 会员状态 / 下载 / 付费专辑解锁 | `模块-波点音乐解锁`（`BodianMusic.sgmodule` + `bdyy.js`） |
| 广告接口（advert / banner / popup / gdt） | `模块-自用去广告合集`（`bodian-clean.js`） |

## 探测方式

合集与脚本都不整份覆盖（拆分后结构已不同）。每日只比对 sha256，
结果写入 `上游更新.md`，有变化时提示手工合并。
