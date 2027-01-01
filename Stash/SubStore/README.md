# SubStore

## 说明
支持 Surge 正式版的参数设置功能. 测落地功能 ability: http-client-policy, 同步配置的定时 cronexp: 55 23 * * *

## 文件
- `SubStore.stoverride` — Stash 覆写模块入口
- `substore-cron-sync-artifacts.min.js` — 本地化脚本（script-providers 引用）
- `substore-sub-store-0.min.js` — 本地化脚本（script-providers 引用）
- `substore-sub-store-1.min.js` — 本地化脚本（script-providers 引用）

## 安装
- Stash → 覆写 → 导入 [Stash/SubStore/SubStore.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/SubStore/SubStore.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/SubStore/SubStore.stoverride
```

## 来源
- 类型：二改（由本仓 `Surge/模块-SubStore/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-SubStore/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
