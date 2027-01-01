# 波点音乐解锁

## 说明
波点音乐：会员状态调试 / 歌曲下载（支持付费专辑导出）/ 付费专辑解锁。去广告已拆分到「去广告合并」模块

## 文件
- `bdyy.js` — 本地化脚本（script-providers 引用）
- `波点音乐解锁.stoverride` — Stash 覆写模块入口

## 安装
- Stash → 覆写 → 导入 [Stash/波点音乐解锁/波点音乐解锁.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E6%B3%A2%E7%82%B9%E9%9F%B3%E4%B9%90%E8%A7%A3%E9%94%81/%E6%B3%A2%E7%82%B9%E9%9F%B3%E4%B9%90%E8%A7%A3%E9%94%81.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E6%B3%A2%E7%82%B9%E9%9F%B3%E4%B9%90%E8%A7%A3%E9%94%81/%E6%B3%A2%E7%82%B9%E9%9F%B3%E4%B9%90%E8%A7%A3%E9%94%81.stoverride
```

## 来源
- 类型：二改（由本仓 `Surge/模块-波点音乐解锁/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-波点音乐解锁/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
