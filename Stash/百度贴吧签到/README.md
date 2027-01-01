# 百度贴吧签到

## 说明
百度贴吧每日自动签到

## 文件
- `tieba-tieba_min.js` — 本地化脚本（script-providers 引用）
- `百度贴吧签到.stoverride` — Stash 覆写模块入口

## 安装
- Stash → 覆写 → 导入 [Stash/百度贴吧签到/百度贴吧签到.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E7%99%BE%E5%BA%A6%E8%B4%B4%E5%90%A7%E7%AD%BE%E5%88%B0/%E7%99%BE%E5%BA%A6%E8%B4%B4%E5%90%A7%E7%AD%BE%E5%88%B0.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E7%99%BE%E5%BA%A6%E8%B4%B4%E5%90%A7%E7%AD%BE%E5%88%B0/%E7%99%BE%E5%BA%A6%E8%B4%B4%E5%90%A7%E7%AD%BE%E5%88%B0.stoverride
```

## 来源
- 类型：二改（由本仓 `Surge/模块-百度贴吧签到/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-百度贴吧签到/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
