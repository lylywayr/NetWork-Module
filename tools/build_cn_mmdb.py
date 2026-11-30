#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成只含中国 IP 的 MaxMind MMDB（GeoIP2 格式），供 Surge 的 geoip-maxmind-url 使用。

数据直接来自上游，不再经过 Surge/Rules/iOS/ChinaCIDR.list 这份中间清单：
  - v2fly/geoip          release/text/cn.txt
  - misakaio/chnroutes2  chnroutes.txt
两份合并后做网段收敛（去掉被包含的、合并相邻的），CN 前缀数从约 9.7k 降到约 7.7k，
覆盖不变但查询更快、库更小。

用法：
  python3 tools/build_cn_mmdb.py            # 生成 Surge/GeoIP/CN.mmdb
  python3 tools/build_cn_mmdb.py --check    # 只校验现有库，不写文件
  python3 tools/build_cn_mmdb.py --dump     # 额外打印前缀统计，便于排查

依赖：pip install mmdb_writer netaddr maxminddb
"""
import argparse
import ipaddress
import os
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "Surge", "GeoIP")
OUT = os.path.join(OUT_DIR, "CN.mmdb")

SOURCES = [
    "https://raw.githubusercontent.com/v2fly/geoip/release/text/cn.txt",
    "https://raw.githubusercontent.com/misakaio/chnroutes2/master/chnroutes.txt",
]

MIN_PREFIXES = 5000  # 低于这个数说明上游异常，保留旧库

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


def fetch(url, retries=3):
    last = None
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "build-cn-mmdb/2.0"})
            with urllib.request.urlopen(req, timeout=45) as r:
                return r.read().decode("utf-8", "replace")
        except Exception as exc:  # noqa: BLE001
            last = exc
            time.sleep(2 * (i + 1))
    print("  ! 下载失败 %s：%s" % (url, last), file=sys.stderr)
    return ""


def collect():
    """抓取上游并收敛成最小前缀集合。"""
    nets, seen = [], 0
    for url in SOURCES:
        text = fetch(url)
        if not text:
            continue
        n = 0
        for line in text.split("\n"):
            s = line.strip()
            if not s or s.startswith("#"):
                continue
            cidr = s.split(",")[0].split()[0]
            if "/" not in cidr or ":" in cidr:
                continue  # 只取 IPv4
            try:
                nets.append(ipaddress.ip_network(cidr, strict=False))
                n += 1
            except ValueError:
                pass
        seen += n
        print("  %s: %d 条" % (url.split("/")[3], n))

    if not nets:
        return []

    collapsed = list(ipaddress.collapse_addresses(nets))
    print("  原始 %d 条 → 收敛后 %d 条" % (seen, len(collapsed)))
    return collapsed


def build(prefixes, out_path):
    from mmdb_writer import MMDBWriter
    from netaddr import IPSet

    writer = MMDBWriter(
        ip_version=6,
        database_type="GeoIP2-Country",
        languages=["en", "zh"],
        description={
            "en": "China IPv4 list built from v2fly/geoip + chnroutes2",
            "zh": "自建中国 IP 库（v2fly geoip + chnroutes2）",
        },
        ipv4_compatible=True,
    )
    for net in prefixes:
        writer.insert_network(IPSet([str(net)]), RECORD)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    writer.to_db_file(out_path)


def check():
    import maxminddb

    if not os.path.exists(OUT):
        print("MMDB 不存在：%s" % OUT, file=sys.stderr)
        return 1
    prefixes = collect()
    if len(prefixes) < MIN_PREFIXES:
        print("上游结果过少，跳过校验", file=sys.stderr)
        return 2
    reader = maxminddb.open_database(OUT)
    step = max(1, len(prefixes) // 200)
    miss = 0
    for net in prefixes[::step]:
        ip = str(net.network_address + 1)
        rec = reader.get(ip)
        if not rec or rec.get("country", {}).get("iso_code") != "CN":
            miss += 1
    print("抽样 %d 条，未命中 %d 条" % (len(prefixes[::step]), miss))
    return 0 if miss == 0 else 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="只校验现有库，不写文件")
    ap.add_argument("--dump", action="store_true", help="打印前缀统计")
    args = ap.parse_args()

    if args.check:
        return check()

    prefixes = collect()
    if len(prefixes) < MIN_PREFIXES:
        print("前缀仅 %d 条，低于阈值 %d，保留旧库" % (len(prefixes), MIN_PREFIXES), file=sys.stderr)
        return 2

    if args.dump:
        for net in prefixes[:10]:
            print("   ", net)

    build(prefixes, OUT)
    print("生成 %s：%d 条前缀，%.1f KB" % (OUT, len(prefixes), os.path.getsize(OUT) / 1024))
    return 0


if __name__ == "__main__":
    sys.exit(main())
