# 五菱签到抽奖

## 说明
接口按 2026-11-11 的 Surge iOS 抓包实测配置：运行时自动抓取并持久化凭证，每天定时签到、查任务并领取可领积分。模块本身不含任何凭证。

## 文件
- `wuling-capture.js` — 本地化脚本（script-providers 引用）
- `wuling-signin.js` — 本地化脚本（script-providers 引用）
- `wuling-status.js` — 本地化脚本（script-providers 引用）
- `五菱签到抽奖.stoverride` — Stash 覆写模块入口

## 安装
- Stash → 覆写 → 导入 [Stash/五菱签到抽奖/五菱签到抽奖.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E4%BA%94%E8%8F%B1%E7%AD%BE%E5%88%B0%E6%8A%BD%E5%A5%96/%E4%BA%94%E8%8F%B1%E7%AD%BE%E5%88%B0%E6%8A%BD%E5%A5%96.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E4%BA%94%E8%8F%B1%E7%AD%BE%E5%88%B0%E6%8A%BD%E5%A5%96/%E4%BA%94%E8%8F%B1%E7%AD%BE%E5%88%B0%E6%8A%BD%E5%A5%96.stoverride
```

## 来源
- 类型：自研（由本仓 `Surge/模块-五菱签到抽奖/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-五菱签到抽奖/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
