# GitHub Raw 反代

## 说明
GitHub Raw 可选反代；CDN=OFF 或不填时不反代

## 文件
- `GitRawAutoCDN.sgmodule` — 模块入口
- `GitRawAutoCDN.js` — 依赖脚本（已本地化到本目录）

## 安装
- Surge：导入 [GitRawAutoCDN.sgmodule](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-GitHubRaw%E5%8A%A0%E9%80%9F/GitRawAutoCDN.sgmodule)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-GitHubRaw%E5%8A%A0%E9%80%9F/GitRawAutoCDN.sgmodule
```

## 参数
```text
CDN:OFF
```

CDN 简写：
OFF = 不反代
JSD = cdn.jsdelivr.net
JSD-F = fastly.jsdelivr.net
JSD-G = gcore.jsdelivr.net
GHP = ghproxy.net
GHP2 = gh-proxy.com
GM = hub.gitmirror.com
LLKK = gh.llkk.cc

自定义反代：直接把 URL 填到 CDN，例如：
https://example.com/{url}

自定义 URL 支持：
{url}
{url_encoded}
{user}
{repo}
{branch}
{path}
{path_encoded}

示例：
CDN=OFF
CDN=JSD
CDN=GHP
CDN=https://example.com/{url}

## 来源

- 类型：二改（早期参考上游，现自维护，无上游目录）
- 上游：见下方原链接
- 上游模块（原链接）：（未记录，需手工补）
- 上游脚本：（无，模块不含脚本）
## 维护记录
- 2026-11-13：从 `egern` 迁入并按 `AGENTS.md` 整理（依赖脚本本地化、链接改写、补中文 README）。
