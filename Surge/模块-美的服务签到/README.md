# 美的服务签到

## 说明
打开美的服务微信小程序自动抓取并刷新登录凭据（CK），每天定时完成美的服务签到。脚本来自 ZenmoFeiShi/Qx（TG@ZenMoFiShi），已适配 Surge 接口。

## 文件
- `美的服务签到.sgmodule` — 模块入口
- `美的服务签到.js` — 抓凭据 + 定时签到脚本（QX 原版适配为 Surge 接口）
- `上游/` — 上游 QX 原版脚本与探测记录：`原版-midea.js`、`原版-midea.snippet`、`README.md`、`上游更新.md`

## 安装
- Surge：导入 [美的服务签到.sgmodule](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E7%BE%8E%E7%9A%84%E6%9C%8D%E5%8A%A1%E7%AD%BE%E5%88%B0/%E7%BE%8E%E7%9A%84%E6%9C%8D%E5%8A%A1%E7%AD%BE%E5%88%B0.sgmodule)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E7%BE%8E%E7%9A%84%E6%9C%8D%E5%8A%A1%E7%AD%BE%E5%88%B0/%E7%BE%8E%E7%9A%84%E6%9C%8D%E5%8A%A1%E7%AD%BE%E5%88%B0.sgmodule
```

## 参数
| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `CronExp` | `10 9 * * *` | 每日定时执行时间（五段 Cron：分 时 日 月 周） |
| `Capture` | `1` | 1=打开 App/小程序时自动抓取并保存 CK；0=关闭抓取，只用已保存的 CK 定时执行 |

## 来源
- 类型：二改
- 上游仓库：ZenmoFeiShi/Qx（TG@ZenMoFiShi）
- 上游模块（原链接）：https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/docs/qx/midea.snippet
- 上游脚本：https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/midea.js（同步版本：v1.0.2（midea.js 2026-12-22，commit 279c6db312））
- 许可证：未声明
- 上游原版模块与其使用的脚本保存在本目录 `上游/`，未做修改，用于比对与溯源（清单与校验值见 `上游/README.md`）
- 本仓库改动：QX → Surge 接口适配（`$task.fetch` → `$httpClient` 回调的 Promise 封装、`$prefs` → `$persistentStore`、`$notify` → `$notification.post`、新增 `Capture` 开关参数）；模块本体为本仓自建。签到/抓取业务逻辑未改。

## 维护记录
- 2026-12-21：新建。从 ZenmoFeiShi/Qx 上游 `midea.js` 适配 Surge 并制作模块，首次收录上游快照并记录 sha256 基线。
- 2026-12-24：跟进上游 1.0.2（commit 279c6db312）——修复 `signStatus=1` 误判已签到导致今日不签到的问题（改为 `signStatus === "3"` 才算已签到），签到后复查积分最多重试 3 次；同步更新上游快照。
