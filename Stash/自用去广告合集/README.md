# 自用去广告合集

## 说明
菜鸟裹裹 / 知乎 / 高德地图 / 今日水印相机 / 波点音乐 去广告合并。波点只含去广告，解锁请另装「波点音乐 解锁」。来源与明细见仓库 README，改动后需重启 App 或清缓存生效。

## 文件
- `bodian-clean.js` — 本地化脚本（script-providers 引用）
- `cainiao.js` — 本地化脚本（script-providers 引用）
- `header.js` — 本地化脚本（script-providers 引用）
- `xhey-ad-clean.js` — 本地化脚本（script-providers 引用）
- `zhihu.js` — 本地化脚本（script-providers 引用）
- `自用去广告合集.stoverride` — Stash 覆写模块入口

## 安装
- Stash → 覆写 → 导入 [Stash/自用去广告合集/自用去广告合集.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E8%87%AA%E7%94%A8%E5%8E%BB%E5%B9%BF%E5%91%8A%E5%90%88%E9%9B%86/%E8%87%AA%E7%94%A8%E5%8E%BB%E5%B9%BF%E5%91%8A%E5%90%88%E9%9B%86.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E8%87%AA%E7%94%A8%E5%8E%BB%E5%B9%BF%E5%91%8A%E5%90%88%E9%9B%86/%E8%87%AA%E7%94%A8%E5%8E%BB%E5%B9%BF%E5%91%8A%E5%90%88%E9%9B%86.stoverride
```

## 来源
- 类型：自研（由本仓 `Surge/模块-自用去广告合集/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-自用去广告合集/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
