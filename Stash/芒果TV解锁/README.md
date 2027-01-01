# 芒果TV解锁

## 说明
芒果 TV 解锁会员：改写 mobile-stream.api.mgtv.com/v1/video/source 的 ticket 参数为会员票据。脚本来自 ZenmoFeiShi/Qx（怎么肥事）。

## 文件
- `芒果TV解锁.js` — 本地化脚本（script-providers 引用）
- `芒果TV解锁.stoverride` — Stash 覆写模块入口

## 安装
- Stash → 覆写 → 导入 [Stash/芒果TV解锁/芒果TV解锁.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E8%8A%92%E6%9E%9CTV%E8%A7%A3%E9%94%81/%E8%8A%92%E6%9E%9CTV%E8%A7%A3%E9%94%81.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E8%8A%92%E6%9E%9CTV%E8%A7%A3%E9%94%81/%E8%8A%92%E6%9E%9CTV%E8%A7%A3%E9%94%81.stoverride
```

## 来源
- 类型：二改（由本仓 `Surge/模块-芒果TV解锁/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-芒果TV解锁/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
