# 波点音乐 解锁

## 说明

只做解锁与下载，不含任何去广告逻辑：

- 会员状态调试
- 歌曲下载（珍藏下载，付费专辑可导出文件）
- 付费专辑解锁

去广告已拆分到 `模块-去广告合并`：广告接口（`advert/info`、`service/banner/positions`、`service/advert/config`、`advert/free/config`、`popup/start/info`、`xs.gdt.qq.com`、`us.l.qq.com`）由那边用 Map Local 拦截，腾讯音乐广告域名走 URL Rewrite，配置净化 `service/conf/all` 由那边的 `bodian-clean.js` 处理。

两个模块互不重叠：本模块的脚本 pattern 已剔除全部广告接口，同一 URL 不会被两个模块各处理一次。

## 文件

- `BodianMusic.sgmodule`

主脚本为上游 `WeiGiegie/666` 的 `bdyy.js`，未本地化，跟随上游更新。如果上游改版导致解锁失效，先看是否需要同步 pattern。

## 安装

- Surge：导入 `https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E6%B3%A2%E7%82%B9%E9%9F%B3%E4%B9%90%E8%A7%A3%E9%94%81/BodianMusic.sgmodule`
- 深链：`surge:///install-module?url=https%3A%2F%2Fraw.githubusercontent.com%2Flylywayr%2FNetWork-Module%2Fmain%2FSurge%2F%25E6%25A8%25A1%25E5%259D%2597-BodianMusic%2FBodianMusic.sgmodule`

## 回退

如果某个功能因为 pattern 收窄而失效，把对应 URL 加回脚本的 pattern 即可。原完整 pattern 见 git 历史（2026-11-24 之前的版本）。

## 来源

- 类型：二改
- 上游：见下方原链接
- 上游模块（原链接）：https://raw.githubusercontent.com/thNylHx/Tools/main/Surge/loonlab/BodianMusic.sgmodule
- 上游脚本：https://raw.githubusercontent.com/WeiGiegie/666/main/bdyy.js
## 维护记录

- 2026-11-13：从 `Surge` 迁入并按 `AGENTS.md` 整理。
- 2026-11-24：拆分为纯解锁模块。移除 4 条广告 URL Rewrite、`bodian-clean.js`、广告接口 pattern；模块名由「波点音乐 高级功能」改为「波点音乐 解锁」。去广告部分并入 `模块-去广告合并`。

## 上游本地化
- 本模块引用的上游脚本已下载到本目录，`script-path` 指向本仓副本；清单与 sha256 见 `上游/SOURCE.md`。
