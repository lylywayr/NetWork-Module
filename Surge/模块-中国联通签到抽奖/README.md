# 中国联通签到抽奖

## 说明
中国联通 App 签到中心自动化 +「我的」页「福利中心」面板（基于中国联通 App 13.3 实机抓包与内置活动 H5 前端代码分析编写）。

- **签到中心自动化**（`unicom_sign.js` 本仓 v2.6.0）：
  - 每日签到（`signin/daySign`）+ 月签有礼领取；
  - 每日任务：`task/taskList`（type=0/1/2/4，含 tagList 标签任务）全部任务自动 `task/completeTask`（带 gettaskip 生成的 orderId）并 `task/getTaskReward` 领话费红包；激励视频（1/9）、活动（3）、第三方 App（8）同样提交尝试；
  - 签到翻倍：后端下发 `doubleBtn.taskId` 时尝试 `task/bannerAdPlayingLogo` 翻倍今日签到奖励；
  - 月签抽奖：`monthSign/msLottery` → `msLotteryResult`；
  - 大转盘抽奖：`lottery/lottery` → `lotteryResult`（消耗话费红包值，服务端 `lotteryCount` 限每日 ≤3 次；未开始 / 余额不足自动跳过）；
  - 兑换页任务：`exchangePage/getTasks` → `completeTask` / `taskReward`；
  - 话费抵扣券兑换：`new_convert/prizeList` 出现「抢兑中」场次且话费红包余额够时，自动兑换最便宜的一张（每天最多一次）；
  - 浮窗任务：`floatingTask/accomplishFloatingTask` → 可领奖时 `getFloatingPrize`；
  - 登录态自动续期：抓到 `loginxx.10010.com/mobileService/onLine.htm` 后每次运行刷新 token。
  - 每个活动独立开关（`EnableSignDouble` / `EnableMonthGift` / `EnableMonthLottery` / `EnableBigWheel` / `EnableExchangeTask` / `EnableFloatingTask` 等），每次运行把结果写入 `UNICOM_SIGN_STATE`。
- **福利中心面板**（`unicom_welfare.js` 本仓 v1.6.0）：入口 =「我的」页顶部红色【福利中心 · 活动面板】横幅（点击直接打开）；面板顶部有说明「按我的地区/账号等信息编写，不保证人人可用、不保证每个活动都出现」：
  - 今日签到情况（已签/未签、连签天数、话费红包、积分、最近执行时间）；
  - 账号管理：每个已保存账号单独启用 / 停用（停用后该账号不参与自动签到/任务/抽奖，凭证保留）；
  - 各活动独立开关（自动签到 / 签到翻倍 / 月签有礼 / 每日任务 / 兑换页任务 / 浮窗任务 / 月签抽奖 / 大转盘 / 话费券兑换 / 抓取签到凭证）；**每项可点进二级详情页**：活动说明、接口步骤、内部功能子开关（共 24 个：SignDaySign / SignRefreshAfter / SignRenew / SignBalanceQuery / SignDoubleSubmit / MonthGiftClaim / TaskTagList / TaskVideo / TaskActivity / TaskThirdParty / TaskOrderId / TaskAutoClaim / ExchangeTaskComplete / ExchangeTaskClaim / FloatingAccomplish / FloatingClaim / MonthLotteryRetry / BigWheelOnce / ExchangePickCheapest / ExchangeOncePerDay / CaptureOnline / CaptureTelephone / CaptureIntegral / CaptureContinuous）、今日结果；
  - 今日执行明细（每个账号本次签到/任务/抽奖结果）；
  - 领取记录 / 获奖记录（最近 40 条）；
  - 已保存签到账号数 + 清空账号；
  - 未接入自动的活动说明（福利月月冲、通通乡村、积分商城）。
  - 问题反馈入口（GitHub Issues：https://github.com/lylywayr/NetWork-Module/issues）。

## 文件
- `中国联通签到抽奖.sgmodule` — 模块入口
- `unicom_welfare.js` — 福利中心面板脚本（本仓 v1.6.0，注入「我的」页顶部横幅 + `/unicompure/*` 面板接口）
- `unicom_sign.js` — 签到 + 每日任务脚本（本仓 v2.6.0）

## 安装
- Surge：导入 [中国联通签到抽奖.sgmodule](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E7%AD%BE%E5%88%B0%E6%8A%BD%E5%A5%96/%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E7%AD%BE%E5%88%B0%E6%8A%BD%E5%A5%96.sgmodule)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E7%AD%BE%E5%88%B0%E6%8A%BD%E5%A5%96/%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E7%AD%BE%E5%88%B0%E6%8A%BD%E5%A5%96.sgmodule
```

## 参数
| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `EnableSign` | `true` | 每日签到总开关 |
| `SignCapture` | `true` | 抓取签到凭证（Cookie / onLine 续期凭证）；抓完所有账号后可关闭 |
| `AutoTask` | `true` | 每日任务（浏览任务+领奖） |
| `AutoLottery` | `true` | 月签抽奖 + 大转盘抽奖（`AutoMonthLottery` / `AutoBigWheel` 未单独设置时跟随） |
| `AutoExchange` | `true` | 话费红包余额够且正在抢兑时自动兑换话费抵扣券 |
| `AutoSignDouble` | `true` | 签到翻倍（后端下发 `doubleBtn.taskId` 时） |
| `AutoMonthGift` | `true` | 月签有礼自动领取 |
| `AutoMonthLottery` | `true` | 月签抽奖 |
| `AutoBigWheel` | `true` | 大转盘抽奖 |
| `AutoExchangeTask` | `true` | 兑换页任务 |
| `AutoFloatingTask` | `true` | 浮窗任务 |

以上开关均可在 App 内「我的 → 福利中心」面板里切换（App 内保存优先于模块参数）。

## 来源
- 类型：自研
- 说明：基于中国联通 App 13.3 实机抓包（签到中心 / activity.10010.com / act.10010.com）与 App 内置 SigininApp H5 前端代码分析编写。
- 许可证：未声明

## 维护记录
- 2026-12-31：`unicom_welfare.js` v1.6.0——修复「去反馈」点击无反应：去掉 `target=_blank`（App WebView 不响应），点击时脚本主动 `window.location.href = FEEDBACK_URL` 并顺手复制链接。
- 2026-12-31：`unicom_sign.js` v2.6.0——新增 `Unicom-Sign-DoubleCapture`（http-response，`signin/daySign` 响应）：把响应里的 `doubleBtn.taskId` 记到 `UNICOM_SIGN_DOUBLE`（当日有效），签到后（含 App 手动签到）自动尝试「签到翻倍」`task/bannerAdPlayingLogo`，成功清除记录、失败原因写入今日执行明细（「签到翻倍未成（xxx）」）。
- 2026-12-31：`unicom_welfare.js` v1.5.0——面板底部新增「问题反馈」区块：GitHub Issues 链接（`https://github.com/lylywayr/NetWork-Module/issues`），点击跳转反馈。
- 2026-12-31：`unicom_welfare.js` v1.4.0——入口只保留「我的」页顶部红色横幅（移除「我的订单」旁小瓦片与相关 mount/fallback 代码，横幅被移除后观察器自动补回）；面板顶部新增说明「本脚本是根据我的地区、账号等信息编写的活动脚本，不保证每个人都能用，也不保证每个活动都能正常出现或领取；以联通 App 内活动页面为准」。
- 2026-12-31：入口醒目化 + 开关实效修正——`unicom_welfare.js` v1.3.0：我的页顶部插入红色渐变横幅「福利中心 · 活动面板」（进入 ›，点击打开面板）；我的订单旁瓦片文字改红加粗并加「福利」红色角标；不再移除 MutationObserver（300ms 防抖，页面重绘后自动补回横幅）。`unicom_sign.js` v2.5.0：`EnableSign` 不再作为全局门（原来关掉签到会连任务/抽奖一起停），改为只控制「今日签到」这一步，关掉后其它开关照常各自执行并备注「自动签到已关闭」；同时从 `DEFAULT_OPTS` 移除无实际用途的旧键 `EnableLottery`。
- 2026-12-31：福利中心面板 v1.2.0 + `unicom_sign.js` v2.4.0——活动项可点击进入**二级详情页**（返回按钮 + 总开关 + 活动说明 / 步骤 / 内部功能子开关 / 今日结果）；新增 24 个子开关并在 `unicom_sign.js` 逐项生效（SignDaySign 签到提交、SignRefreshAfter 签到后刷新、SignRenew 续期、SignBalanceQuery 查余额、SignDoubleSubmit 翻倍提交、MonthGiftClaim 月签领取、TaskTagList/TaskVideo/TaskActivity/TaskThirdParty/TaskOrderId/TaskAutoClaim 每日任务细分、ExchangeTaskComplete/ExchangeTaskClaim 兑换页任务、FloatingAccomplish/FloatingClaim 浮窗、MonthLotteryRetry 月签抽奖重试、BigWheelOnce 大转盘每天 1 次、ExchangePickCheapest 换最便宜/最大、ExchangeOncePerDay 每天 1 次、CaptureOnline/CaptureTelephone/CaptureIntegral/CaptureContinuous 抓包子开关）。
- 2026-12-31：福利中心面板 v1.1.0 + `unicom_sign.js` v2.3.0——新增**账号级启用/停用**（面板「账号管理」开关 → `POST /unicompure/account` → 写回 `UNICOM_SIGN_ACCOUNTS[].enabled`，停用账号自动跳过）；`UNICOM_SIGN_STATE` 补充 `enabled` / `notes` / `updatedAt`（停用账号沿用上次状态）；面板补充「今日执行明细」、活动各项接口规则说明；`/unicompure/get` 增加 `accounts` 摘要，接口名单增加 `account`。
- 2026-12-31：**移除全部去广告/净化内容**——删除 `unicom-ad-clean.js`、`[Rule]` 2 条 REJECT、`[URL Rewrite]` homepopup、`[Map Local]` 4 个图标；目录/文件/模块名改为 `模块-中国联通签到抽奖` / `中国联通签到抽奖.sgmodule` / `中国联通 · 签到抽奖`；新增 `unicom_welfare.js` v1.0.0（福利中心面板 + `/unicompure/*` 接口，含清空账号）；`unicom_sign.js` 不变（v2.2.0）。
- 2026-12-31：新增「我的 → 福利中心」面板：各活动独立开关（`EnableSignDouble` / `EnableMonthGift` / `EnableMonthLottery` / `EnableBigWheel` / `EnableExchangeTask` / `EnableFloatingTask` 等，可在面板切换，App 内保存优先）；`unicom_sign.js` v2.2.0 按开关逐项执行并把运行结果写入 `UNICOM_SIGN_STATE`（签到情况 / 连签 / 红包 / 积分 / 领取与获奖记录最多 120 条）；新增接口 `/unicompure/get`、`/unicompure/state`。
- 2026-12-31：主文件名 `UnicomSign.sgmodule` → `中国联通净化签到.sgmodule`（AGENTS §1.4 `<品牌><功能>.sgmodule`）；`#!name` 改为「中国联通 · 净化签到」。（该名称随后于同日改为「中国联通 · 签到抽奖」）
- 2026-12-30：`unicom_sign.js` v2.1.0——每日任务改用 `type=0/1/2/4` 并解析 `tagList`（实测「随时查询剩余流量」仅 type=2 下发，已成功领 +0.01 元）；`completeTask` 前调用 `m.client.10010.com/taskcallback/topstories/gettaskip` 生成 orderId（32 位随机串）；不再跳过 type 1/9 激励视频等任务，一律尝试 completeTask → getTaskReward；`daySign`/`getContinuous` 返回 `doubleBtn.taskId` 时尝试 `task/bannerAdPlayingLogo` 签到翻倍。
- 2026-12-30：新建。`unicom_sign.js` v2.0.0：反编译 App 13.3 内置 SigininApp H5 补齐签到中心全部可自动领取接口（任务/抽奖/兑换/浮窗），实测账号任务领取成功。
