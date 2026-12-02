# Biliverse · Enhanced

## 说明

哔哩哔哩增强模式：自定义首页顶栏/标签页/底部导航、分区页与我的页内容

模块本体与全部脚本都在本仓，`script-path` 指向本仓 raw，不依赖上游发布地址。

## 文件


- `Biliverse.Enhanced.PreferencePanes.json`
- `Biliverse.Enhanced.sgmodule`
- `request.bundle.js`
- `response.bundle.js`
- `上游/原版-*.sgmodule` — 上游模块快照，`上游/SOURCE.md` 记录版本与脚本 sha256

## 安装

```
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-Biliverse-Enhanced/Biliverse.Enhanced.sgmodule
```

## 为什么本地化

- 本仓维护地址，不随上游改版本号失效
- 上游把脚本挂在 `releases/download/v0.6.4/...`，升版即 404；本地化后由本仓 raw 提供

## 来源

- 类型：上游本地化
- 上游：`Biliverse/Enhanced`（模块本体与脚本均原样引入，仅把脚本地址改指本仓）
- 上游快照与版本见 `上游/SOURCE.md`

## 同步

`tools/sync_upstream_modules.py` 每天比对上游发布：模块本体或脚本变化时
重新下载、重写地址并更新 `上游/`，由 CI 提交。

