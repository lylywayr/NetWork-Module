# 华住会签到

## 说明
打开华住会 App 的签到页自动抓 Cookie，每天 00:05 自动签到。脚本来自 evilbutcher/QuantumultX。

## 文件
- `gate.js` — 本地化脚本（script-providers 引用）
- `hzh.js` — 本地化脚本（script-providers 引用）
- `华住会签到.stoverride` — Stash 覆写模块入口

## 安装
- Stash → 覆写 → 导入 [Stash/华住会签到/华住会签到.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E5%8D%8E%E4%BD%8F%E4%BC%9A%E7%AD%BE%E5%88%B0/%E5%8D%8E%E4%BD%8F%E4%BC%9A%E7%AD%BE%E5%88%B0.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E5%8D%8E%E4%BD%8F%E4%BC%9A%E7%AD%BE%E5%88%B0/%E5%8D%8E%E4%BD%8F%E4%BC%9A%E7%AD%BE%E5%88%B0.stoverride
```

## 来源
- 类型：二改（由本仓 `Surge/模块-华住会签到/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-华住会签到/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
