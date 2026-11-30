# 小黑盒签到

## 说明

打开小黑盒 App 自动抓取 Cookie 与签到签名参数，按 `cron_time` 每日定时签到；凭据只存在 Surge 本机存储，通知里的异常信息做脱敏。

单脚本双模式：`http-request` 抓包时保存 `account/home_v2` 或 `task/sign` 的 Cookie 与完整 URL，`cron` 触发时复用该请求签名去签到，签到结果用通知回执（连续天数 / 重复签到 / 失败原因）。

## 文件

- `小黑盒签到.sgmodule`
- `heybox.js`（上游脚本，未改逻辑）

## 安装

- Surge：导入 `https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E5%B0%8F%E9%BB%91%E7%9B%92%E7%AD%BE%E5%88%B0/%E5%B0%8F%E9%BB%91%E7%9B%92%E7%AD%BE%E5%88%B0.sgmodule`

先打开一次小黑盒 App（进首页即可）触发抓包，再等定时任务或手动运行一次脚本。

## 参数

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `cron_time` | `30 8 * * *` | 每日签到时间，五段 cron，只负责触发 |
| `policy` | `节点选择` | `api.xiaoheihe.cn` 走的策略组；本机默认组名不是 `Proxy`，所以本地化时改成「节点选择」 |

## 来源

- 类型：上游本地化（脚本逻辑未改，只把 `script-path` 换成本仓 raw）
- 上游模块：`https://son.zhiaon.top/m/xiaoheihe-checkin.sgmodule`（作者 6otho，Minis 转换，v1.0.0）
- 上游脚本：`https://raw.githubusercontent.com/zhiaon/Modules/main/surge_scripts/heybox.js`（原始出处 6otho 的 Loon 插件 `Loon_tool/Js/heybox.js`）
- 许可证：未声明（仅自用）
- 上游原版：模块与脚本都保存在 `上游/`，清单与 sha256 见 `上游/SOURCE.md`
- 本仓库改动：`#!category` 由 `签到` 改为 `签到任务`；补 `#!date`；`policy` 默认值由 `Proxy` 改为本机存在的「节点选择」；`script-path` 指向本仓 `heybox.js`

## 维护记录

- 2026-11-29：从 `son.zhiaon.top` 迁入并本地化；脚本 `node --check` 通过，模块经 Surge 官方校验通过。
