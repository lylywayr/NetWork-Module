# 扫描全能王

## 说明
这是 `扫描全能王.sgmodule` 的整理目录，作为普通功能模块保留。

## 使用方式
- 在 `Surge` 中导入 `扫描全能王.sgmodule`。
- 打开 `扫描全能王` App。
- 在 App 内任意页面停留几秒，自动触发 `get_user_attribute` 抓取请求。
- 收到 `Cookie 获取成功` 通知后，定时任务会按计划执行抽奖。

导入链接：
- `surge:///install-module?url=https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E6%89%AB%E6%8F%8F%E5%85%A8%E8%83%BD%E7%8E%8B%E6%8A%BD%E5%A5%96/%E6%89%AB%E6%8F%8F%E5%85%A8%E8%83%BD%E7%8E%8B.sgmodule`

## 文件
- `扫描全能王.sgmodule`
- `camscanner.cookie.js`
- `camscanner.js`
- `camscanner.png`

## 说明补充
- 抓取请求：`/user/cs/get_user_attribute`
- 定时任务：默认每天 `10:15`
- 清除 Cookie：`camscanner_clear=true`
- 调试开关：`camscanner_debug=true`

## 来源

- 类型：二改（早期参考上游，现自维护，无上游目录）
- 上游：见下方原链接
- 上游模块（原链接）：（未记录，需手工补）
- 上游脚本：（无，模块不含脚本）
## 上游
- 上游模块本体保存在本目录 `上游/`，未做修改；清单见 `上游/SOURCE.md`。
