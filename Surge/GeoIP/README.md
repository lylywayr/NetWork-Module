# GeoIP 数据库

## 说明

`CN.mmdb` 是**只含中国 IP** 的 MaxMind MMDB（GeoIP2-Country 格式），供 Surge 的 `geoip-maxmind-url` 使用。

数据直接来自上游，不再经过中间清单：

- `v2fly/geoip` → `release/text/cn.txt`
- `misakaio/chnroutes2` → `chnroutes.txt`

两份合并后做网段收敛（合并相邻、去掉被包含的），约 12,000 条原始前缀收敛到约 7,700 条，覆盖不变但库更小、查询更快。

## 为什么只含 CN

Surge 的 `GEOIP,CN` 只需要回答「是不是中国 IP」。库里只有 CN，非 CN 的查询直接 miss，判定速度快，也不会因为第三方库把某些海外 IP 误标成 CN 而走错路。

## 生成

```bash
python3 tools/build_cn_mmdb.py          # 生成 / 覆盖 Surge/GeoIP/CN.mmdb
python3 tools/build_cn_mmdb.py --check  # 只校验现有库覆盖率，不写文件
```

依赖：`pip install mmdb_writer netaddr maxminddb`

**自动更新**：`.github/workflows/sync-ios-rules.yml` 每天 UTC 19:20 同步规则后会自动重建这个库，无需手工介入。前缀数低于 5,000 时脚本会拒绝覆盖，避免上游异常导致库被写坏。

## 引用

在 Surge 配置 `[General]`：

```ini
geoip-maxmind-url = https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/GeoIP/CN.mmdb
```

在 `[Rule]` 里就可以用：

```ini
GEOIP,CN,DIRECT
```

配合 `disable-geoip-db-auto-update = false`，Surge 会按需重新下载这个库。
