# IP 纯净度面板

## 说明
在「策略组」页面底部显示当前出口 IP 的纯净度：IPv4、归属地、ASN、线路类型（住宅·家宽 / 机房·云 / 移动网络）与风险等级。点右上角刷新按钮立即检测，或按 30 秒间隔自动更新。

## 文件
- `IPPurity.sgmodule` — 模块入口
- `ip-purity.js` — 依赖脚本（已本地化到本目录）

## 安装
- Surge：导入 [IPPurity.sgmodule](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-IP%E7%BA%AF%E5%87%80%E5%BA%A6%E6%A3%80%E6%B5%8B/IPPurity.sgmodule)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-IP%E7%BA%AF%E5%87%80%E5%BA%A6%E6%A3%80%E6%B5%8B/IPPurity.sgmodule
```

## 来源

- 类型：二改（早期参考上游，现自维护，无上游目录）
- 上游：见下方原链接
- 上游模块（原链接）：（未记录，需手工补）
- 上游脚本：（无，模块不含脚本）
## 维护记录
- 2026-11-13：从 `surge-modules` 迁入并按 `AGENTS.md` 整理（依赖脚本本地化、链接改写、补中文 README）。
