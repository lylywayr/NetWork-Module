# 美团签到领券

## 说明
美团 App 签到 / 活动 / 领券自动化：红包签到（evolve signpost 重放）、天天神券（签到领豆 / 必中符 / 浏览 30 豆 / 限时抢红包）、小象超市买菜币（签到 / 分享 / 浏览任务 / 3|7 天礼包）、福利社惠省领券（sendCouponWork），并自动抓取登录 token 与各活动上下文；支持「学习」其它活动 POST 请求并每日重放；「我的」页 H5 卡片（npay 支付设置 / cube 楼层）注入入口横幅与状态面板。

## 文件
- `meituan_cookie.js` — 本地化脚本（script-providers 引用）
- `meituan_panel.js` — 本地化脚本（script-providers 引用）
- `meituan_sign.js` — 本地化脚本（script-providers 引用）
- `美团签到领券.stoverride` — Stash 覆写模块入口

## 安装
- Stash → 覆写 → 导入 [Stash/美团签到领券/美团签到领券.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E7%BE%8E%E5%9B%A2%E7%AD%BE%E5%88%B0%E9%A2%86%E5%88%B8/%E7%BE%8E%E5%9B%A2%E7%AD%BE%E5%88%B0%E9%A2%86%E5%88%B8.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E7%BE%8E%E5%9B%A2%E7%AD%BE%E5%88%B0%E9%A2%86%E5%88%B8/%E7%BE%8E%E5%9B%A2%E7%AD%BE%E5%88%B0%E9%A2%86%E5%88%B8.stoverride
```

## 来源
- 类型：自研（由本仓 `Surge/模块-美团签到领券/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-美团签到领券/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
