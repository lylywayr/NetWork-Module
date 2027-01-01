# 屏蔽iOS更新

## 说明
仅拦截 iOS 系统更新（OTA）检测与下载域名。纯连接层拦截，无需 MITM，与 tvOS 描述文件配合作为双重防护。随时可开关。

## 文件
- `屏蔽iOS更新.stoverride` — Stash 覆写模块入口

## 安装
- Stash → 覆写 → 导入 [Stash/屏蔽iOS更新/屏蔽iOS更新.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E5%B1%8F%E8%94%BDiOS%E6%9B%B4%E6%96%B0/%E5%B1%8F%E8%94%BDiOS%E6%9B%B4%E6%96%B0.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E5%B1%8F%E8%94%BDiOS%E6%9B%B4%E6%96%B0/%E5%B1%8F%E8%94%BDiOS%E6%9B%B4%E6%96%B0.stoverride
```

## 来源
- 类型：自研（由本仓 `Surge/模块-屏蔽iOS更新/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-屏蔽iOS更新/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
