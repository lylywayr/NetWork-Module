# 拼多多签到

## 说明
打开拼多多百亿补贴会员页（打卡页）自动抓取登录凭据（CK），每天定时完成签到与消费券点亮任务。脚本来自 ZenmoFeiShi/Qx（TG@ZenMoFiShi），已适配 Surge 接口。

## 文件
- `拼多多签到.js` — 本地化脚本（script-providers 引用）
- `拼多多签到.stoverride` — Stash 覆写模块入口

## 安装
- Stash → 覆写 → 导入 [Stash/拼多多签到/拼多多签到.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E6%8B%BC%E5%A4%9A%E5%A4%9A%E7%AD%BE%E5%88%B0/%E6%8B%BC%E5%A4%9A%E5%A4%9A%E7%AD%BE%E5%88%B0.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E6%8B%BC%E5%A4%9A%E5%A4%9A%E7%AD%BE%E5%88%B0/%E6%8B%BC%E5%A4%9A%E5%A4%9A%E7%AD%BE%E5%88%B0.stoverride
```

## 来源
- 类型：二改（由本仓 `Surge/模块-拼多多签到/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-拼多多签到/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
