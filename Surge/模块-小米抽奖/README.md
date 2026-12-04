# 小米抽奖

## 说明
这是 `小米抽奖.sgmodule` 的整理目录，作为普通功能模块保留。

## 使用方式
- 在 `Surge` 中导入 `小米抽奖.sgmodule`。

导入链接：
- `surge:///install-module?url=https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E5%B0%8F%E7%B1%B3%E6%8A%BD%E5%A5%96/%E5%B0%8F%E7%B1%B3%E6%8A%BD%E5%A5%96.sgmodule`

抓取路径：
- 打开小米商城 App。
- 进入 `狂欢礼` 或对应抽奖活动页。
- 命中请求后会保存 `Cookie` 与活动配置，之后可执行定时签到。

模块内容：
- `小米抽奖 Cookie`：负责抓取活动 Cookie 与活动配置。
- `小米抽奖签到`：每天 `08:30` 执行任务和抽奖。

## 文件
- `小米抽奖.sgmodule`
- `milottery.js`
- `mishop.png`

## 来源

- 类型：二改（早期参考上游，现自维护，无上游目录）
- 上游：见下方原链接
- 上游模块（原链接）：（未记录，需手工补）
- 上游脚本：（无，模块不含脚本）
## 上游
- 上游模块本体保存在本目录 `上游/`，未做修改；清单见 `上游/SOURCE.md`。
