# 中国联通净化签到

## 说明

- **福利中心面板**（`unicom-ad-clean.js` 本仓扩展）：App 内「我的 → 我的订单旁 → 福利中心」：各活动独立开关（自动签到 / 签到翻倍 / 月签有礼 / 每日任务 / 兑换页任务 / 浮窗任务 / 月签抽奖 / 大转盘 / 话费券兑换 / 抓取签到凭证）、今日签到情况（已签/未签、连签天数、话费红包、积分、最近执行时间）、领取记录 / 获奖记录（最近 120 条）、未接入自动活动说明（福利月月冲、通通乡村等）。
  - 每日签到（`signin/daySign`）+ 月签有礼领取；
  - 每日任务：`task/taskList`（type=0/1/2/4，含 tagList 标签任务）全部任务自动 `task/completeTask`（带 gettaskip 生成的 orderId）并 `task/getTaskReward` 领话费红包；激励视频（1/9）、活动（3）、第三方 App（8）同样提交尝试；
  - 月签抽奖：`monthSign/msLottery` → `msLotteryResult`；
  - 大转盘抽奖：`lottery/lottery` → `lotteryResult`（消耗话费红包值，服务端 `lotteryCount` 限每日 ≤3 次；未开始 / 余额不足自动跳过）；
  - 兑换页任务：`exchangePage/getTasks` → `completeTask` / `taskReward`；
  - 话费抵扣券兑换：`new_convert/prizeList` 出现「抢兑中」场次且话费红包余额够时，自动兑换最便宜的一张（每天最多一次）；
  - 浮窗任务：`floatingTask/accomplishFloatingTask` → 可领奖时 `getFloatingPrize`；
  - 登录态自动续期：抓到 `loginxx.10010.com/mobileService/onLine.htm` 后每次运行刷新 token。

## 文件
- `中国联通净化签到.sgmodule` — 模块入口
- `unicom_sign.js` — 签到 + 每日任务脚本（本仓 v2.2.0）

## 安装
- Surge：导入 [中国联通净化签到.sgmodule](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E5%87%80%E5%8C%96%E7%AD%BE%E5%88%B0/%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E5%87%80%E5%8C%96%E7%AD%BE%E5%88%B0.sgmodule)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E5%87%80%E5%8C%96%E7%AD%BE%E5%88%B0/%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E5%87%80%E5%8C%96%E7%AD%BE%E5%88%B0.sgmodule
```

## 参数
| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `EnableSign` | `true` | 每日签到总开关 |
| `SignCapture` | `true` | 抓取签到凭证（Cookie / onLine 续期凭证）；抓完所有账号后可关闭 |
| `AutoTask` | `true` | 每日任务（浏览任务+领奖）、兑换页任务、浮窗任务 |
| `AutoLottery` | `true` | 月签抽奖 + 大转盘抽奖 |
| `AutoExchange` | `true` | 话费红包余额够且正在抢兑时自动兑换话费抵扣券 |
| `AutoSignDouble` | `true` | 签到翻倍（后端下发 `doubleBtn.taskId` 时） |
| `AutoMonthGift` | `true` | 月签有礼自动领取 |
| `AutoMonthLottery` | `true` | 月签抽奖 |
| `AutoBigWheel` | `true` | 大转盘抽奖 |
| `AutoExchangeTask` | `true` | 兑换页任务 |
| `AutoFloatingTask` | `true` | 浮窗任务 |
| `HideNearbyTab` | `true` | 隐藏首页「附近 闪送」 |
| `HideHomeTabs` | `true` | 隐藏首页购物频道栏 |
| `HideHomeFeed` | `true` | 隐藏首页底部推荐流与兜底卡片 |
| `HideReminder` | `false` | 隐藏首页全部服务提醒（默认保留真实流量余量提醒） |
| `HideMyDevice` | `true` | 隐藏「我的」页「我的设备」卡片 |
| `HideMyPoints` | `true` | 隐藏「我的」页「到期积分」卡片 |
| `HideMyWallet` | `true` | 隐藏「我的」页「我的钱包」卡片 |
| `HideMyGrid` | `true` | 隐藏「我的」页底部两排推广图标 |

## 来源
- 许可证：未声明
- 本仓库改动：`unicom_sign.js` 由 v1.0.6 扩展到 v2.1.0——新增每日任务完成+领奖、月签抽奖、大转盘抽奖、兑换页任务、话费抵扣券兑换、浮窗任务，新增 `AutoTask` / `AutoLottery` / `AutoExchange` 参数；`unicom-ad-clean.js` 未改；模块 `script-path` 改指本仓 raw。

## 维护记录
- 2026-12-30：`unicom_sign.js` v2.1.0——每日任务改用 `type=0/1/2/4` 并解析 `tagList`（实测「随时查询剩余流量」仅 type=2 下发，已成功领 +0.01 元）；`completeTask` 前调用 `m.client.10010.com/taskcallback/topstories/gettaskip` 生成 orderId（32 位随机串）；不再跳过 type 1/9 激励视频等任务，一律尝试 completeTask → getTaskReward；`daySign`/`getContinuous` 返回 `doubleBtn.taskId` 时尝试 `task/bannerAdPlayingLogo` 签到翻倍。
- 2026-12-31：主文件名 `UnicomSign.sgmodule` → `中国联通净化签到.sgmodule`（AGENTS §1.4 `<品牌><功能>.sgmodule`）；`#!name` 改为「中国联通 · 净化签到」。
- 2026-12-31：新增「我的 → 福利中心」面板（`unicom-ad-clean.js` 注入）：各活动独立开关（`EnableSignDouble` / `EnableMonthGift` / `EnableMonthLottery` / `EnableBigWheel` / `EnableExchangeTask` / `EnableFloatingTask` 等，可在面板切换，App 内保存优先）；`unicom_sign.js` v2.2.0 按开关逐项执行并把运行结果写入 `UNICOM_SIGN_STATE`（签到情况 / 连签 / 红包 / 积分 / 领取与获奖记录最多 120 条）；新增接口 `/unicompure/get`、`/unicompure/state`。
