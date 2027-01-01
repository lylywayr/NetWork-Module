# B站每日任务

## 说明
定时任务及Cookie获取

## 文件
- `B站每日任务.stoverride` — Stash 覆写模块入口
- `bilibili-BiliBiliDailyBonus.js` — 本地化脚本（script-providers 引用）

## 安装
- Stash → 覆写 → 导入 [Stash/B站每日任务/B站每日任务.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/B%E7%AB%99%E6%AF%8F%E6%97%A5%E4%BB%BB%E5%8A%A1/B%E7%AB%99%E6%AF%8F%E6%97%A5%E4%BB%BB%E5%8A%A1.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/B%E7%AB%99%E6%AF%8F%E6%97%A5%E4%BB%BB%E5%8A%A1/B%E7%AB%99%E6%AF%8F%E6%97%A5%E4%BB%BB%E5%8A%A1.stoverride
```

## 来源
- 类型：二改（由本仓 `Surge/模块-B站每日任务/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-B站每日任务/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
