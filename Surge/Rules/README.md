# 规则清单

## 说明

供 Surge 配置引用的规则清单，由 GitHub Actions 每日生成，不在模块里。

- `iOS/`：iOS 可用版规则清单，剔除 macOS 专有的 `PROCESS-NAME` 规则，见 [iOS/README.md](iOS/README.md)

## 生成方式

`build_ios_rules.py`（清单）+ `build_cn_asn.py`（ASN）+ `split_game_rules.py`（游戏拆分），
由 `.github/workflows/sync-ios-rules.yml` 每天 UTC 19:20 依次执行。

流程统一为：**多源拉取（有几个拉几个）→ 合并去重 → 验证（缺失 / 不属于）→ 生成**。
验证不通过就保留旧文件，不会写入残缺结果。

- `Command.list`：CommandCode 专用清单（手工维护，不参与每日生成）

## 引用

```ini
RULE-SET,https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/Rules/iOS/Google.list,谷歌服务,no-resolve
DOMAIN-SET,https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/Rules/iOS/GameCN.dset,DIRECT
RULE-SET,https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/Rules/iOS/ASN-CN.list,DIRECT
```

首次加载后如未生效，执行一次 `external-resource update` 强制拉取。

## 维护记录

- 2026-11-27：新增 `iOS/` 子目录，常用清单剔除 macOS 专有规则，GitHub Actions 每日同步。
- 2026-12-02：清单、ASN、游戏拆分统一为「多源 + 合并去重 + 验证后生成」；删除不再被引用的 `Muse.list`、`MuseIPs.txt`、`ZhipuExtra.list` 及其采集流水线。
