# 芒果tv解锁会员

## 说明
芒果 TV 解锁会员：改写 mobile-stream.api.mgtv.com/v1/video/source 的 ticket 参数为会员票据。脚本来自 ZenmoFeiShi/Qx（怎么肥事）。

## 文件
- `芒果TV解锁.sgmodule` — 模块入口
- `芒果TV解锁.js` — 请求改写脚本（QX 原版适配为 Surge 接口）
- `上游/` — 上游 QX 原版脚本与探测记录：`原版-mgtv_vip.js`、`原版-mgtv_vip.snippet`、`README.md`、`上游更新.md`

## 安装
- Surge：导入 [芒果TV解锁.sgmodule](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E8%8A%92%E6%9E%9CTV%E8%A7%A3%E9%94%81/%E8%8A%92%E6%9E%9CTV%E8%A7%A3%E9%94%81.sgmodule)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E8%8A%92%E6%9E%9CTV%E8%A7%A3%E9%94%81/%E8%8A%92%E6%9E%9CTV%E8%A7%A3%E9%94%81.sgmodule
```

## 参数
无参数。

## 来源
- 类型：二改
- 上游仓库：ZenmoFeiShi/Qx（怎么肥事）
- 上游模块（原链接）：https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/mgtv_vip.snippet
- 上游脚本：https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/mgtv_vip.js（同步版本：2026-05-14（mgtv_vip.js 2026-05-14））
- 许可证：未声明
- 上游原版模块与其使用的脚本保存在本目录 `上游/`，未做修改，用于比对与溯源（清单与校验值见 `上游/README.md`）
- 本仓库改动：QX → Surge 接口适配（`$task.fetch` → `$httpClient` 回调的 Promise 封装、`$prefs` → `$persistentStore`、`$notify` → `$notification.post`）；模块本体为本仓自建。业务逻辑未改。

## 维护记录
- 2026-12-21：新建。从 ZenmoFeiShi/Qx 上游 `mgtv_vip.js` 适配 Surge 并制作模块，首次收录上游快照并记录 sha256 基线。
