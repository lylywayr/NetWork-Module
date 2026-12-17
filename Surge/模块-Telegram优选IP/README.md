# Telegram 优选 IP

## 说明

将 Telegram DC5 的劣化 IP 重写到同一数据中心的优选 IP：Telegram 访问 `91.108.56.100/101/104/107/125/126/128/156` 时，由 Surge 的 `[Host]` 映射轮询改写到 `91.108.56.147 / 135 / 130`。`use-local-host-item-for-proxy = true` 让经代理的连接也吃这套映射。

不依赖规则集、脚本或 MITM；装上即生效，没有参数。

## 文件

- `Telegram优选IP.sgmodule` —— 本仓版模块入口
- `上游/` —— 上游原件与溯源：`原版-FKTG.sgmodule`、`README.md`

## 安装

- Surge：导入 [Telegram优选IP.sgmodule](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-Telegram%E4%BC%98%E9%80%89IP/Telegram%E4%BC%98%E9%80%89IP.sgmodule)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-Telegram%E4%BC%98%E9%80%89IP/Telegram%E4%BC%98%E9%80%89IP.sgmodule
```

## 用法

1. 安装后在 Surge「模块」里确认「Telegram 优选 IP」已开启。
2. 无需其他配置；Telegram 访问上述劣化 DC5 地址时会自动改写到优选地址。
3. 验证：`surge-cli module list` 应出现 `[on] Telegram 优选 IP`。

## 来源

- 类型：上游本地化
- 上游仓库：Repcz/Tool（作者 Repcz；镜像 BOBOLAOSHIV587/Rules）
- 上游模块（原链接）：https://raw.githubusercontent.com/BOBOLAOSHIV587/Rules/main/JS/FuckTelegram/FKTG.sgmodule
- 上游脚本：（无）
- 上游版本：`#!date=2026-01-21`，模块原件 sha256 `369a46e751627d579cf2b817a075ecf69fb42ff0865626a2a88dddbcc6e19594`
- 许可证：未声明
- 上游原版模块与其使用的脚本保存在本目录 `上游/`，未做修改，用于比对与溯源（清单与校验值见 `上游/README.md`）
- 本仓库改动：`#!name` 改为 `Telegram 优选 IP`、`#!desc` 中文化、`#!category` 由 `⚙️ ▸ Function` 改为 `工具面板`；IP 映射逻辑与地址未改。

## 维护记录

- 2026-12-17：新建。从 Repcz/Tool 的 FKTG 模块（BOBOLAOSHIV587/Rules 镜像）本地化，统一类别为 `工具面板`，收录上游原件快照并接入每日探测。
