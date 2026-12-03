# 百度贴吧每日自动签到

## 说明

百度贴吧每日自动签到。

## 文件

- `TiebaSignin.sgmodule`
- `tieba-tieba_min.js`
- `上游/` —— 上游原件与副本：
- `原版-tieba_min.js`
- `原版-tieba_signin.sgmodule`

## 安装

- Surge：`https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-%E7%99%BE%E5%BA%A6%E8%B4%B4%E5%90%A7%E7%AD%BE%E5%88%B0/TiebaSignin.sgmodule`

## 来源

- 类型：上游本地化
- 上游：`blackmatrix7/ios_rule_script`
- 上游模块（原链接）：https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/script/tieba/tieba_signin.sgmodule
- 上游脚本：https://gist.githubusercontent.com/blackmatrix7/cebabe7a385fc6a9ad32e2f7a35851dc/raw/1363d8720c92267d0a97fcd8eb98673760891fc9/tieba_min.js
- 上游版本：0039ea26（tag `-`）
- 上游模块原件 sha256：`0039ea2611d48077ec4da1b98db21b7e763b6ce6878bb7820ef111b8a2f6f8bd`（1512 B）

### 链接怎么走

- 根目录 `TiebaSignin.sgmodule` 的 `script-path` → 根目录脚本（本仓地址）
- `上游/原版-tieba_signin.sgmodule` 的 `script-path` → `上游/原版-<脚本>`（本仓地址，便于整份对照）
- 每天的工作流按本节记录的原链接抓取、比对 sha256

## 维护记录

- 自动生成，改动来自上游或 `tools/sync_upstream_modules.py`
