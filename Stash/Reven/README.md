# Reven

## 说明
支持一键解锁 RevenueCat、Superwall 和 Adapty (Adapty 需卸载重装 App 才生效)。如果遇到解锁后报错或闪退的 App (比如 Filebar)，可以直接在模块设置里填名字跳过它！(默认填 '-' 代表全部 App 正常解锁)

## 文件
- `Reven.stoverride` — Stash 覆写模块入口

## 安装
- Stash → 覆写 → 导入 [Stash/Reven/Reven.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/Reven/Reven.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/Reven/Reven.stoverride
```

## 来源
- 类型：二改（由运行时安装的同名 Surge 模块适配；该 Surge 模块不在本仓）
- 对应 Surge 模块：不在本仓（外部安装）

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
