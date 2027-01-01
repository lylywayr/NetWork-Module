# iRingo-WeatherKit

## 说明
iOS 18 & macOS 15 & watchOS 11 1.解锁全部天气功能 2.修改空气质量数据 3.修改下一小时降水数据 4.修改天气数据 5.修改天气预警数据

## 文件
- `iRingo-WeatherKit.stoverride` — Stash 覆写模块入口
- `weatherkit-request.js` — 本地化脚本（script-providers 引用）
- `weatherkit-response.js` — 本地化脚本（script-providers 引用）

## 安装
- Stash → 覆写 → 导入 [Stash/iRingo-WeatherKit/iRingo-WeatherKit.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/iRingo-WeatherKit/iRingo-WeatherKit.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/iRingo-WeatherKit/iRingo-WeatherKit.stoverride
```

## 来源
- 类型：二改（由本仓 `Surge/模块-iRingo-WeatherKit/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-iRingo-WeatherKit/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
