# 星星充电签到

## 说明
打开星星充电小程序进入「星积分」页自动抓取登录凭据（CK），每天定时完成签到、领取充电奖励与任务积分。脚本来自 ZenMoFeiShi/Qx（TG@ZenMoFiShi），已适配 Surge 接口。

## 文件
- `星星充电签到.js` — 本地化脚本（script-providers 引用）
- `星星充电签到.stoverride` — Stash 覆写模块入口

## 安装
- Stash → 覆写 → 导入 [Stash/星星充电签到/星星充电签到.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E6%98%9F%E6%98%9F%E5%85%85%E7%94%B5%E7%AD%BE%E5%88%B0/%E6%98%9F%E6%98%9F%E5%85%85%E7%94%B5%E7%AD%BE%E5%88%B0.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E6%98%9F%E6%98%9F%E5%85%85%E7%94%B5%E7%AD%BE%E5%88%B0/%E6%98%9F%E6%98%9F%E5%85%85%E7%94%B5%E7%AD%BE%E5%88%B0.stoverride
```

## 来源
- 类型：二改（由本仓 `Surge/模块-星星充电签到/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-星星充电签到/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
