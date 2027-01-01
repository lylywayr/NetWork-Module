# Telegram跳转修复

## 说明
将 t.me 链接跳转至指定 Telegram 客户端。

## 文件
- `Telegram跳转修复.stoverride` — Stash 覆写模块入口
- `TgRedirect.js` — 本地化脚本（script-providers 引用）

## 安装
- Stash → 覆写 → 导入 [Stash/Telegram跳转修复/Telegram跳转修复.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/Telegram%E8%B7%B3%E8%BD%AC%E4%BF%AE%E5%A4%8D/Telegram%E8%B7%B3%E8%BD%AC%E4%BF%AE%E5%A4%8D.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/Telegram%E8%B7%B3%E8%BD%AC%E4%BF%AE%E5%A4%8D/Telegram%E8%B7%B3%E8%BD%AC%E4%BF%AE%E5%A4%8D.stoverride
```

## 来源
- 类型：自研（由本仓 `Surge/模块-Telegram跳转修复/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-Telegram跳转修复/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
