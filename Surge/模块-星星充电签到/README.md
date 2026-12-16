# 星星充电签到

## 说明
打开星星充电小程序进入「星积分」页自动抓取登录凭据（CK），每天 08:50 定时完成签到、领取充电奖励与任务积分。

## 文件
- `星星充电签到.sgmodule` — 模块入口
- `星星充电签到.js` — 抓凭据 + 每日签到 / 任务脚本（QX 原版适配为 Surge 接口）
- `上游/` — 上游 QX 原版脚本与探测记录：`原版-XXCD.js`、`README.md`、`上游更新.md`

## 安装
- Surge：导入 [星星充电签到.sgmodule](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E6%98%9F%E6%98%9F%E5%85%85%E7%94%B5%E7%AD%BE%E5%88%B0/%E6%98%9F%E6%98%9F%E5%85%85%E7%94%B5%E7%AD%BE%E5%88%B0.sgmodule)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E6%98%9F%E6%98%9F%E5%85%85%E7%94%B5%E7%AD%BE%E5%88%B0/%E6%98%9F%E6%98%9F%E5%85%85%E7%94%B5%E7%AD%BE%E5%88%B0.sgmodule
```

## 参数
| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `CronExp` | `50 8 * * *` | 每日定时执行时间（五段 Cron：分 时 日 月 周），默认每天 08:50 |
| `Capture` | `1` | 1=打开小程序进入「星积分」页时自动抓取并保存 CK；0=关闭抓取，只用已保存的 CK 定时执行 |

## 用法
1. 打开星星充电小程序，进入「星积分」页面。经过 `gateway.starcharge.com` / `gateway.sccncdn.com` 的 `/apph5/` 请求会触发抓取，抓到后弹「登录凭据获取成功」通知。
2. 之后每天按 `CronExp` 自动签到、领取充电奖励与任务积分，结果用通知回报。
3. 通知提示 CK 过期时，重新打开小程序进入「星积分」页即可自动更新 CK。

## 来源
- 类型：二改
- 上游仓库：ZenmoFeiShi/Qx（TG@ZenMoFiShi）
- 上游模块（原链接）：（上游只有 QX 脚本，无独立模块文件；`rewrite_local` / `task_local` / `MITM` 配置写在脚本头部注释）
- 上游脚本：https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/XXCD.js（同步版本：commit 380d9f132b，2026-12-16）
- 许可证：未声明
- 上游原版模块与其使用的脚本保存在本目录 `上游/`，未做修改，用于比对与溯源（清单与校验值见 `上游/README.md`）
- 本仓库改动：QX → Surge 接口适配（`$task.fetch` → `$httpClient` 的 Promise 封装、`$prefs` → `$persistentStore`、`$notify` → `$notification.post`）；新增 `Capture` 开关参数；过期提示文案 QX → Surge；模块本体为本仓自建。签名（MD5）、请求体加密（SM3 / SM2）等业务逻辑未改。

## 维护记录
- 2026-12-16：新建。从 ZenmoFeiShi/Qx 上游 `XXCD.js` 适配 Surge 并制作模块，首次收录上游快照并开启每日 sha256 探测。
