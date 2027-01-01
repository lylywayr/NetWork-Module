# 咪咕视频解锁

## 说明
咪咕视频解锁会员画质：改写播放接口参数并注入会员请求头与 Cookie（force rateType=4 / 4K / HDR / 杜比）。脚本来自 ZenmoFeiShi/Qx（怎么肥事）。

## 文件
- `咪咕视频解锁.js` — 本地化脚本（script-providers 引用）
- `咪咕视频解锁.stoverride` — Stash 覆写模块入口

## 安装
- Stash → 覆写 → 导入 [Stash/咪咕视频解锁/咪咕视频解锁.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E5%92%AA%E5%92%95%E8%A7%86%E9%A2%91%E8%A7%A3%E9%94%81/%E5%92%AA%E5%92%95%E8%A7%86%E9%A2%91%E8%A7%A3%E9%94%81.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E5%92%AA%E5%92%95%E8%A7%86%E9%A2%91%E8%A7%A3%E9%94%81/%E5%92%AA%E5%92%95%E8%A7%86%E9%A2%91%E8%A7%A3%E9%94%81.stoverride
```

## 来源
- 类型：二改（由本仓 `Surge/模块-咪咕视频解锁/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-咪咕视频解锁/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
