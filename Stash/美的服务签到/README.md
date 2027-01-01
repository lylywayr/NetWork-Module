# 美的服务签到

## 说明
打开美的服务微信小程序自动抓取并刷新登录凭据（CK），每天定时完成美的服务签到。脚本来自 ZenmoFeiShi/Qx（TG@ZenMoFiShi），已适配 Surge 接口。

## 文件
- `美的服务签到.js` — 本地化脚本（script-providers 引用）
- `美的服务签到.stoverride` — Stash 覆写模块入口

## 安装
- Stash → 覆写 → 导入 [Stash/美的服务签到/美的服务签到.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E7%BE%8E%E7%9A%84%E6%9C%8D%E5%8A%A1%E7%AD%BE%E5%88%B0/%E7%BE%8E%E7%9A%84%E6%9C%8D%E5%8A%A1%E7%AD%BE%E5%88%B0.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E7%BE%8E%E7%9A%84%E6%9C%8D%E5%8A%A1%E7%AD%BE%E5%88%B0/%E7%BE%8E%E7%9A%84%E6%9C%8D%E5%8A%A1%E7%AD%BE%E5%88%B0.stoverride
```

## 来源
- 类型：二改（由本仓 `Surge/模块-美的服务签到/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-美的服务签到/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
