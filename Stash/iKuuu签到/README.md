# iKuuu签到

## 说明
iKuuu 每日签到：按设定时间签到，另有每 10 分钟本地补签检查；Cookie 失效时等待重新登录，当天成功后不重复提交，可选通知服务器回执与剩余流量。

## 文件
- `iKuuu签到.stoverride` — Stash 覆写模块入口
- `ikuuu-checkin.js` — 本地化脚本（script-providers 引用）
- `ikuuu-cookie.js` — 本地化脚本（script-providers 引用）

## 安装
- Stash → 覆写 → 导入 [Stash/iKuuu签到/iKuuu签到.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/iKuuu%E7%AD%BE%E5%88%B0/iKuuu%E7%AD%BE%E5%88%B0.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/iKuuu%E7%AD%BE%E5%88%B0/iKuuu%E7%AD%BE%E5%88%B0.stoverride
```

## 来源
- 类型：二改（由运行时安装的同名 Surge 模块适配；该 Surge 模块不在本仓）
- 对应 Surge 模块：不在本仓（外部安装）

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
