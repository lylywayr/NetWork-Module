# WPS签到

## 说明
按 WPS Office 26.11.0（build 26.11.0193140）砸壳包逆向复核：自动抓 wps_sid，每天 10 点抢限量爆款，再做签到、智点领取、打卡领会员、天天抽奖、会员试用、福利中心领券、小程序打卡并领昨日奖励。新增 26.11.0 的 custom_page 智点活动（HD2026102710505525）；活动号、页面号、任务开关都在模块设置里改，组件号自动发现，模块本身不含任何凭证。

## 文件
- `WPS签到.stoverride` — Stash 覆写模块入口
- `wps-cookie.js` — 本地化脚本（script-providers 引用）
- `wps-learn.js` — 本地化脚本（script-providers 引用）
- `wps-signin.js` — 本地化脚本（script-providers 引用）
- `wps-status.js` — 本地化脚本（script-providers 引用）

## 安装
- Stash → 覆写 → 导入 [Stash/WPS签到/WPS签到.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/WPS%E7%AD%BE%E5%88%B0/WPS%E7%AD%BE%E5%88%B0.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/WPS%E7%AD%BE%E5%88%B0/WPS%E7%AD%BE%E5%88%B0.stoverride
```

## 来源
- 类型：自研（由本仓 `Surge/模块-WPS签到/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-WPS签到/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
