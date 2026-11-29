# GeoIP 数据库

## 说明

`CN.mmdb` 是用本仓 `Surge/Rules/iOS/ChinaCIDR.list` 生成的**只含中国 IP** 的 MaxMind MMDB，供 Surge 的 `geoip-maxmind-url` 使用。

好处是「规则清单」和「GeoIP 库」同源：清单每天构建，重新跑一次脚本即可生成同版本的库，不会出现两套数据各说各话。

## 引用

在 Surge 配置 `[General]`：

```ini
geoip-maxmind-url = https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/GeoIP/CN.mmdb
```

在 `[Rule]` 里就可以用：

```ini
GEOIP,CN,DIRECT
```

## 生成

```bash
python3 tools/build_cn_mmdb.py          # 重新生成 CN.mmdb
python3 tools/build_cn_mmdb.py --check  # 只抽检现有文件是否覆盖清单
```

依赖：`pip install mmdb_writer netaddr`。

`CN.mmdb` 是二进制文件（约 150 KB），每次 `ChinaCIDR.list` 更新后重跑脚本并一起提交即可。

## 验证

- 清单内随机抽样 20 条，全部返回 `CN`
- `8.8.8.8`、`43.65.240.1`（阿里云新加坡）、`1.118.1.1`（京东香港）等海外段均返回空，不会误判
