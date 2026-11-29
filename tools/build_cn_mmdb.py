#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""用本仓的 ChinaCIDR.list 生成只含中国 IP 的 MaxMind MMDB（GeoIP2 格式）。

用途：给 Surge 的 `geoip-maxmind-url` 用，替代第三方 GeoIP2-CN 库。
数据来源就是 `Surge/Rules/iOS/ChinaCIDR.list`，保证「规则清单」和「GeoIP 库」同源。

用法：
  python3 tools/build_cn_mmdb.py            # 生成 Surge/GeoIP/CN.mmdb
  python3 tools/build_cn_mmdb.py --check    # 只对比现有文件与清单是否一致

依赖：pip install mmdb_writer netaddr
"""
import argparse
import ipaddress
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIST = os.path.join(ROOT, "Surge", "Rules", "iOS", "ChinaCIDR.list")
OUT_DIR = os.path.join(ROOT, "Surge", "GeoIP")
OUT = os.path.join(OUT_DIR, "CN.mmdb")

RECORD = {
    "country": {
        "iso_code": "CN",
        "names": {"en": "China", "zh": "中国"},
    },
    "continent": {
        "code": "AS",
        "names": {"en": "Asia", "zh": "亚洲"},
    },
}


def load_prefixes(path):
    prefixes = []
    with open(path, encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split(",")
            if parts[0] == "IP-CIDR":
                prefixes.append(ipaddress.ip_network(parts[1], strict=False))
    return prefixes


def build(prefixes, out_path):
    from mmdb_writer import MMDBWriter
    from netaddr import IPSet

    writer = MMDBWriter(
        ip_version=6,
        database_type='GeoIP2-Country',
        languages=['en', 'zh'],
        description={'en': 'China IP list built from ChinaCIDR.list', 'zh': '自建中国 IP 库（ChinaCIDR）'},
        ipv4_compatible=True,
    )
    # 逐个网段插入；IPSet 支持批量，按 /24 以上粒度直接写入
    for net in prefixes:
        writer.insert_network(IPSet([str(net)]), RECORD)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    writer.to_db_file(out_path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="只检查现有 MMDB 是否覆盖清单")
    args = ap.parse_args()

    prefixes = load_prefixes(LIST)
    if not prefixes:
        print("清单为空，终止", file=sys.stderr)
        return 2

    if args.check:
        import maxminddb
        if not os.path.exists(OUT):
            print("MMDB 不存在：%s" % OUT)
            return 1
        reader = maxminddb.open_database(OUT)
        miss = 0
        for net in prefixes[:: max(1, len(prefixes) // 200)]:
            ip = str(net.network_address + 1)
            rec = reader.get(ip)
            if not rec or rec.get("country", {}).get("iso_code") != "CN":
                miss += 1
        print("抽样 200 条，未命中 %d 条" % miss)
        return 0 if miss == 0 else 1

    build(prefixes, OUT)
    size = os.path.getsize(OUT)
    print("生成 %s：%d 条前缀，%.1f KB" % (OUT, len(prefixes), size / 1024))
    return 0


if __name__ == "__main__":
    sys.exit(main())
