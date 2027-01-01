# ScriptHub

## 说明
https://script.hub

## 文件
- `Rewrite-Parser.js` — 本地化脚本（script-providers 引用）
- `ScriptHub.stoverride` — Stash 覆写模块入口
- `rule-parser.js` — 本地化脚本（script-providers 引用）
- `script-converter.js` — 本地化脚本（script-providers 引用）
- `script-hub.js` — 本地化脚本（script-providers 引用）

## 安装
- Stash → 覆写 → 导入 [Stash/ScriptHub/ScriptHub.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/ScriptHub/ScriptHub.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/ScriptHub/ScriptHub.stoverride
```

## 来源
- 类型：二改（由运行时安装的同名 Surge 模块适配；该 Surge 模块不在本仓）
- 对应 Surge 模块：不在本仓（外部安装）

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
