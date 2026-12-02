# 上游来源：Rabbit-Spec/Surge · Weibo (Moore)

- 类型：二改（多上游）
- 上游模块：https://raw.githubusercontent.com/Rabbit-Spec/Surge/Master/Module/Spec/Weibo/Moore/Weibo.sgmodule
- 本地化方式：三个净化脚本引入本仓（`raw-*.js`），`script-path` 改指本仓 raw

## 上游原件校验

| 上游文件 | 本地文件 | sha256 | 大小 |
| --- | --- | --- | --- |
| https://raw.githubusercontent.com/Rabbit-Spec/Surge/Master/Module/Spec/Weibo/Moore/Profile.js | `raw-Profile.js` | `b59b0c2845cc07bf53a14e97a207998d624fc1fd5aa55d7376ca6521381a2ffd` | 9506 B |
| https://raw.githubusercontent.com/Rabbit-Spec/Surge/Master/Module/Spec/Weibo/Moore/UserShow.js | `raw-UserShow.js` | `c22c63c443d82ef0cf7247368a3ea186f5385df0162162e3646cd466b88a055e` | 5366 B |
| https://raw.githubusercontent.com/Rabbit-Spec/Surge/Master/Module/Spec/Weibo/Moore/Weibo.js | `raw-Weibo.js` | `b6dcaf1c8ccf0e069d94c07b6bb360d310074df1139944216e6e0ed86b3af77d` | 25401 B |

## 已移除的上游引用（2026-12-03）

上游模块里还有 5 条脚本和 4 条 Map Local 指向 `https://hub.nan.ge/...`。
该域名现已 **NXDOMAIN**（`1.1.1.1` DoH 返回 rcode=3，`nan.ge` 本身仍在），
脚本与图片都拉不到，规则等同于空转，已从本仓 sgmodule 中删除：

- `Script/Weibo/Config.js`（cron 配置注入）
- `Script/Weibo/Launch.js`（开屏）
- `Script/Weibo/Message.js`（消息列表）
- `Script/Weibo/Timeline.js`（时间线去广告）
- `Script/Weibo/Wallet.js`（微博钱包）
- `Mock/Weibo/*.gif|png`（4 张占位图）

GitHub 上的镜像仓（如 `iuu666/Backup`）只有 Rabbit 那 3 个脚本，没有这 5 个。
要恢复对应功能，需要找到还活着的镜像或改用其它实现。
