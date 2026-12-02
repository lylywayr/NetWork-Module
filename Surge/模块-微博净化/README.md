# 微博净化

## 说明

微博官方 App 净化：时间线去广告、个人信息页精简。基于 Rabbit-Spec 的 Moore 版。

**功能范围有缩减**：上游另有 5 条脚本与 4 张占位图托管在 `hub.nan.ge`，
该域名已下线（NXDOMAIN），开屏、消息列表、钱包、cron 配置注入这几项无法运行，
本仓已把这些死引用删掉。详见 `上游/SOURCE.md`。

## 文件

- `Weibo.sgmodule` —— 安装入口
- `raw-Profile.js`、`raw-UserShow.js`、`raw-Weibo.js` —— 本地化后的净化脚本
- `Profile.js`、`UserShow.js`、`Weibo.js` —— 可读版（与 raw- 同源，便于阅读）
- `Blank_Dict.json` —— 净化用的空白字典
- `上游/` —— 上游原件与 `SOURCE.md`

## 安装

- Surge：`https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/模块-微博净化/Weibo.sgmodule`

## 来源

- 类型：二改
- 上游：`Rabbit-Spec/Surge` 的 `Module/Spec/Weibo/Moore`
- 镜像参考：`iuu666/Backup`（仅含 3 个净化脚本）

## 维护记录

- 2026-12-03：移除指向已下线 `hub.nan.ge` 的 9 条规则；脚本全部指向本仓。
