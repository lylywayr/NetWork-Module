# 美团签到领券


## v2.0.0（2027-01-02）：App 内「福利中心」完整面板

- **面板（`meituan_panel.js` v2.0.0，http-response 注入 + http-request 接口）**：在「我的」页 H5 卡片（会员营销 gundam 卡 / cube 楼层 / npay 支付设置页 / 买菜币页）顶部插红色横幅「🧧 美团福利 · 福利中心　红包签到✓ · 天天神券✓ …」→ 点开底部面板：
  - **今日情况**：上次运行时间 + 每项 ✓/✗ 与详情文字（来自 `MT_STATE`）
  - **活动开关**：5 组（红包签到 / 天天神券 / 买菜币 / 福利社领券 / 学习重放）→ 点进二级详情页：活动说明、接口 / 步骤、总开关 + 子开关、今日结果
  - **领取记录**：最近 30 条（`MT_RECORDS`，签到成功 / 必中符 / 买菜币奖励 / 福利社领券等）
  - **抓取状态**：token 脱敏、红包签到 / 天天神券 / 买菜币 / 福利社是否抓到、学习条数
  - **其它**：清空本机抓取数据（两击确认）、问题反馈（GitHub Issues）
- **17 个开关 `MT_OPTS`**（面板勾选即存，定时任务优先读它；默认全开）：
  `EnableSign` `EnableShenquan` `EnableMall` `EnableFulishe` `EnableLearn`（总开关）
  `SignReplay`；`SC_SignBean` `SC_Prop` `SC_BrowseBean` `SC_Lottery`；`MC_CheckIn` `MC_Share` `MC_Task` `MC_WeekGift` `MC_Coupon`；`FS_SendCoupon`；`LEARN_Replay`
- **面板接口**（sgmodule 新增 `美团-面板接口` = http-request，pattern `^https://(npay|i|mall|market.waimai)\.meituan\.com/__mtpanel/`，本地 JSON 响应，不发外网）：
  `/__mtpanel/get` 读开关 / 状态 / 记录 / 抓取摘要；`/__mtpanel/save` 保存 `MT_OPTS`；`/__mtpanel/clear` 清空本机抓取与记录
- **`meituan_sign.js` v2.0.0**：读 `MT_OPTS` 子开关逐项执行；成功领取写入 `MT_RECORDS`；`ok` 语义修正（「今日已签 / 已领」算 ok）；`Status=1` 体检增加开关摘要；`Clear=1` 一并清记录。
- **`meituan_cookie.js` v1.1.0**：学习抓取过滤噪声（`comments / feedback / report / upload / evaluate / track / log` 不学）。
- 测试：`test_meituan_panel.js` **32/32**（注入 / 详情数据 / get / save / clear / snippet 语法），`test_meituan.js` **48/48**；浏览器实测面板渲染、二级详情、勾选保存、返回列表。

## 说明
美团 App（imeituan 13.1.202，build 377539，arm64）签到 / 活动 / 领券自动化模块（Surge）。

- **抓取（`meituan_cookie.js` v1.0.0）**：美团 App / 内置 H5 的请求经过 Surge 时自动保存：
  - `MT_COOKIE`：各域名 Cookie（`i.meituan.com` / `i.waimai.meituan.com` / `media.meituan.com` / `mall.meituan.com` 等）与全局 `token`；
  - `MT_SIGN_REQ`：**红包签到**请求（`i.meituan.com/evolve/signin/signpost/*`）的 URL + 请求头 + 请求体，定时任务原样重放；
  - `MT_WAIMAI`：**天天神券**上下文（`token` / `wm_latitude` / `wm_longitude` / `parActivityId`，来自 `i.waimai.meituan.com/cfeplay/playcenter/*` 表单）；
  - `MT_MALL`：**买菜币**会话（`mall.meituan.com/api/c/mallcoin/*` 的 query 串 + 请求头 `t`）；
  - `MT_FULISHE`：**福利社 / 惠省**上下文（`media.meituan.com/fulishemini/*` 的 `wm_logintoken` / `open_id` / `unionid` / `userid` 等）；
  - `MT_LEARNED`（`Learn=1`）：**学习**其它活动 POST 请求（最多 16 条），`Tasks=learn` 每日重放 —— 用于覆盖没有内置协议的活动（膨胀 `rights-apigw.meituan.com/api/rights/inflate/*V2`、闪购 `peppermall.meituan.com/outdistribution/play/right/issue`、买药 / 每日券等，凡在 MITM 域名内手动点过领取即被学习）。
- **定时任务（`meituan_sign.js` v1.0.0）**：每天 `CronExp` 执行，通知回报每项结果：
  - `sign` 红包签到：重放抓到的 `evolve/signin/signpost` 请求，解析 `data[0].circleSignTimes` 与 `signInAwardRecords`（cash 奖励金 / coupon 券）；
  - `shenquan` 天天神券（`i.waimai.meituan.com/cfeplay/playcenter/batchgrabred/`）：
    - `drawPoints/v2` 签到领豆（每天 7 次，间隔 ≥30 分钟，服务端判定）
    - `doAction` `action=SiginInGetProp` 每日签到领必中符
    - `sendTaskRedBean` `portraitId=498` 浏览天天神券 30 豆
    - `corepage` → `drawlottery` → `acceptRed` 限时抢红包（仅活动时段有 `batchId`）
  - `mall` 买菜币（`mall.meituan.com/api/c/mallcoin/checkIn/`）：
    - `getUserInfo` 余额、`userCheckInNew` 每日签到、`getShareReward` 分享奖励、
      `queryTaskListInfoV2` → `takeTask` 领任务 → `taskEventComplete?eventType=6` 逛商品 → `takeTaskReward` 领奖、
      `getCheckInMainView` → `getWeekContinuousRewardNew` 3/7 天连签礼包、`couponList` 可兑券数；
  - `fulishe` 福利社 / 惠省领券：`POST media.meituan.com/fulishemini/couponActivity/sendCouponWork`（`{token, aiScene:"", version:2}`，`code 200` 领到 / `1014` 今日已领 / `401` 登录失效）；
  - `learn` 重放 `MT_LEARNED` 里的学习请求。
- **状态 / 清空（`meituan_sign.js`，`Status=1`）**：在 Surge 脚本页长按「美团-状态」查看：登录 token（脱敏）、各域名 Cookie、四类上下文是否抓到、学习条数、上次运行逐项结果；`Clear=1` 时先清空本机抓取内容。

- **「我的」页入口横幅（`meituan_panel.js` v1.0.0）**：美团 App 的「我的」tab 本身是 MSC 小程序容器（`imeituan://www.meituan.com/msc?appId=ef65c96fc1f046a9&targetPath=/pages/main-profile/index`，本地包渲染，不是 H5，改不了 HTML）；「我的」页里的 H5 卡片楼层可以改：`npay.meituan.com/resource/pay-settings/index.html?scene=mt_mine&cube_id=49415`（支付设置 cube）、`i.meituan.com/awp/hfe/block/index.html?cube_h=...&cube_i=...`（cube 楼层）、`mall.meituan.com/ssr/mall-fe-c-ssr/checkin/index.html`（买菜币页）、`market.waimai.meituan.com/gundam/<id>/index.html?...page_source=meMemberEntryMarketingCard`（「我的」页顶部会员营销卡片：惊喜多选1 / 赞萌露比周边 / 2026年度报告，以及 market.waimai 其它 H5）。脚本往这些 HTML 响应里注入红色横幅「🧧 美团福利 · 签到领券　各任务 ✓/✗」，点开面板看上次运行逐项结果 + 抓取状态（token 脱敏、四类上下文是否抓到、学习条数），「刷新」重载页面、「关闭」收起。数据全部来自本机 $persistentStore。

## 文件
- `美团签到领券.sgmodule` — 模块入口
- `meituan_cookie.js` — 抓取脚本（http-request）
- `meituan_sign.js` — 定时任务 + 状态（cron / generic）
- `meituan_panel.js` — 入口横幅 + 完整「福利中心」面板 + `/__mtpanel/*` 接口（http-response 注入 + http-request 本地响应）

## 安装
- Surge：导入 [美团签到领券.sgmodule](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E7%BE%8E%E5%9B%A2%E7%AD%BE%E5%88%B0%E9%A2%86%E5%88%B8/%E7%BE%8E%E5%9B%A2%E7%AD%BE%E5%88%B0%E9%A2%86%E5%88%B8.sgmodule)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E7%BE%8E%E5%9B%A2%E7%AD%BE%E5%88%B0%E9%A2%86%E5%88%B8/%E7%BE%8E%E5%9B%A2%E7%AD%BE%E5%88%B0%E9%A2%86%E5%88%B8.sgmodule
```

## 参数
| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `CronExp` | `5 8 * * *` | 每日定时执行时间（五段 Cron） |
| `Tasks` | `all` | 要做的任务：`all` 或 `sign,shenquan,mall,fulishe,learn` 的逗号列表 |
| `Capture` | `1` | 1=打开美团 App / 对应页面时自动抓取；0=关闭抓取（已存保留） |
| `Learn` | `1` | 1=同时学习其它活动 POST 请求；0=关闭学习 |
| `Clear` | `0` | 改成 1 后手动运行「美团-状态」清空本机抓取内容（换号/重抓） |

## 首次抓取指引（打开一次对应页面即可）
| 要抓的内容 | 在美团 App 里怎么走 |
| --- | --- |
| 红包签到请求（`MT_SIGN_REQ`） | 我的 → 福利中心 → 领红包 → 点一次「签到」；或 首页 → 红包签到 → 签到 |
| 登录 Cookie / token（`MT_COOKIE`） | 打开上面任一页面 / 任意 `i.meituan.com` 页面 |
| 天天神券上下文（`MT_WAIMAI`） | 外卖 → 天天神券（或 神券）页面 |
| 买菜币会话（`MT_MALL`） | 小象超市 → 我的 → 买菜币（签到）页面 |
| 福利社上下文（`MT_FULISHE`） | 福利社 / 惠省 领券页（或微信小程序「美团惠省」） |
| 其它活动（`MT_LEARNED`） | 活动页里手动点一次「领取 / 签到 / 抽奖」 |

## 接口与请求格式（复核 2026-12-31）
| 接口 | 方法 | 关键参数 |
| --- | --- | --- |
| `https://i.meituan.com/evolve/signin/signpost/<id>?yodaReady=h5&...` | POST | 抓包原样重放（URL + 头 + 体） |
| `https://i.waimai.meituan.com/cfeplay/playcenter/batchgrabred/drawPoints/v2` | POST form | `token` |
| `.../batchgrabred/doAction` | POST form | `parActivityId, wm_latitude, wm_longitude, token, action=SiginInGetProp` |
| `.../batchgrabred/sendTaskRedBean` | POST form | `parActivityId, wm_latitude, wm_longitude, token, portraitId=498` |
| `.../batchgrabred/corepage` / `drawlottery` / `acceptRed` | POST form | `parActivityId, token, batchId` |
| `https://mall.meituan.com/api/c/mallcoin/checkIn/getUserInfo` | GET | query 串 + 头 `t`（= 页面 query 的 `token`） |
| `.../mallcoin/checkIn/userCheckInNew` | POST JSON | `{userId, riskMap:{platform:5, app:95, utm_term, uuid, utm_medium, fingerprint:""}}` |
| `.../mallcoin/checkIn/getShareReward` | GET | `shareBusinessType=2&userId=` |
| `.../mallcoin/checkIn/queryTaskListInfoV2` / `takeTask` / `taskEventComplete` / `takeTaskReward` | GET | `userId` / `taskId&activityId` / `eventType=6` / 任务字段 |
| `.../mallcoin/checkIn/getCheckInMainView` / `getWeekContinuousRewardNew` | GET / POST JSON | `time=` / `{userId, rewardDate, riskMap}` |
| `https://media.meituan.com/fulishemini/couponActivity/sendCouponWork` | POST JSON | `{token, aiScene:"", version:2}` |

抓取明文（实网复核 2026-12-31）：
- `POST i.meituan.com/evolve/signin/signpost/100219`（无登录 Cookie）→ `{"code":100,"msg":"登录失败，请重新登录"}`（接口存在，需带 Cookie）；
- `POST i.waimai.meituan.com/cfeplay/playcenter/batchgrabred/drawPoints/v2`（空 token）→ `{"code":7,"subCode":0,"msg":"未登录异常"}`；
- `POST media.meituan.com/fulishemini/couponActivity/sendCouponWork`（空 token）→ `{"code":403,"msg":"token cannot be empty"}`，假 token → `{"code":401,"msg":"请重新登录"}`。

## 来源
- 类型：自研
- 依据：美团 App 13.1.202 解包分析（`imeituan` arm64 209 MB，`com.meituan.imeituan` 13.1.202 / 377539；二进制内可见 `mtgsig`、`mall.meituan.com/member/sign.html`、`rights-apigw.meituan.com/api/rights/inflate/*` 等）+ 上述 H5 接口实网复核（2026-12-31）。
- 说明：`evolve/signin/signpost`、`batchgrabred`、`mallcoin`、`fulishemini` 都是 App/小程序内 H5 页面调用（URL 由服务端下发，不在二进制里），模块按抓包重放 / 页面同构请求实现。
- 许可证：未声明

## 未接入 / 说明
- 美团 App 原生 API（`apimobile.meituan.com`，需 `mtgsig` 动态签名）未直接调用：本模块不 MITM `apimobile.meituan.com`，避免证书校验导致 App 异常。
- 美团游戏中心（玩游戏中停留时长任务）需要真实页面停留，不自动。
- 美团答题（MGC Pike WebSocket，`wss://pikem0-bj.sankuai.com/pike/?bizId=mgc_connect`）Surge 脚本不支持 WebSocket，未接入。
- 需要通过「学习」重放的活动请求，若带短时效签名（如 `mtgsig`）可能重放失败（通知里会显示 成功/失败 条数）。

## 维护记录
- 2026-12-31：新建。`meituan_cookie.js` v1.0.0（Cookie / 红包签到 / 天天神券 / 买菜币 / 福利社 / 学习抓取）、`meituan_sign.js` v1.0.0（sign / shenquan / mall / fulishe / learn 任务 + 状态 + 清空），`美团签到领券.sgmodule`；Node 模拟 Surge 环境测试 48/48 通过（抓取 13 项、任务 28 项、状态/清空 7 项）。
- 2026-12-31：新增「我的」页入口横幅 `meituan_panel.js` v1.0.0 + `美团-面板`（http-response，命中 npay 支付设置页 / cube 楼层 / 买菜币页，注入 红色横幅 + 状态面板；MITM 追加 `npay.meituan.com`）。说明：美团「我的」tab 是 MSC 小程序容器（本地包渲染）不是 H5，无法像联通 myinfo12 那样在整页注入；改为在「我的」页的 H5 卡片楼层（cube_id=49415 支付设置 / cube block 页）注入横幅。Node 模拟测试 19/19。
- 2026-12-31：实测「我的」页截图反馈 → 该页是原生/MRN 渲染（会员块、每日领券、美团币、钱包等都不是 H5），之前的 npay cube 并未在页面出现。从 Surge logbook 抓到「我的」页实际加载的 H5：`market.waimai.meituan.com/gundam/Je9q68be/index.html?page_source=meMemberEntryMarketingCard&resourceId=...`（会员营销卡片，3 张）。`meituan_panel.js` v1.0.1 注入目标追加 `market.waimai.meituan.com/`（整个 host，仅 Content-Type 含 html 才注入），sgmodule 的 `美团-面板` pattern 同步；测试 21/21。
