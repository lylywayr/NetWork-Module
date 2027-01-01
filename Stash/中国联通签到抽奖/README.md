# 中国联通签到抽奖

## 说明
中国联通 App 签到中心自动化（签到/每日任务/抽奖/话费券兑换/浮窗）+「我的」页福利中心面板（活动开关/签到情况/领取与获奖记录）

## 文件
- `unicom_sign.js` — 本地化脚本（script-providers 引用）
- `unicom_welfare.js` — 本地化脚本（script-providers 引用）
- `中国联通签到抽奖.stoverride` — Stash 覆写模块入口

## 安装
- Stash → 覆写 → 导入 [Stash/中国联通签到抽奖/中国联通签到抽奖.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E7%AD%BE%E5%88%B0%E6%8A%BD%E5%A5%96/%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E7%AD%BE%E5%88%B0%E6%8A%BD%E5%A5%96.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E7%AD%BE%E5%88%B0%E6%8A%BD%E5%A5%96/%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E7%AD%BE%E5%88%B0%E6%8A%BD%E5%A5%96.stoverride
```

## 来源
- 类型：自研（由本仓 `Surge/模块-中国联通签到抽奖/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-中国联通签到抽奖/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
