#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成「中国 IP 所属 ASN」规则集，供 Surge 用 IP-ASN 规则替代 GEOIP,CN。

数据源：RIPE Stat country-asns（resource=CN, lod=1）
  https://stat.ripe.net/data/country-asns/data.json?resource=CN&lod=1
  只取 routed（真正在 BGP 中宣告的 ASN），跳过 non_routed。
  该列表来自 RIR 注册国 + BGP 状态，天然排除 AWS / 微软 / 苹果这类
  「在中国有 PoP 但注册国不在 CN」的 ASN，不会把境外地址误判成国内。

输出格式：每行 `IP-ASN,<n>`，首部带来源与统计注释。
"""
import argparse
import json
import os
import re
import sys
import urllib.request
from datetime import datetime, timezone

API = "https://stat.ripe.net/data/country-asns/data.json?resource={cc}&lod=1"
UA = {"User-Agent": "surge-rules-builder/1.0"}


def fetch(cc, timeout=180):
    req = urllib.request.Request(API.format(cc=cc), headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", "replace"))


def parse_asns(payload):
    """从 RIPE Stat 返回里取出 routed / non_routed 的 ASN 集合。"""
    countries = (payload.get("data") or {}).get("countries") or []
    if not countries:
        raise ValueError("RIPE Stat 返回里没有 countries")
    c = countries[0]

    def grab(field):
        raw = c.get(field) or ""
        return {int(x) for x in re.findall(r"AsnSingle\((\d+)\)", raw)}

    return grab("routed"), grab("non_routed")


def render(asns, cc, stamp, extra):
    head = [
        "# NAME: ASN-%s（%s 归属的 ASN）" % (cc, cc),
        "# DESC: 由 RIPE Stat country-asns 的 routed 列表生成，可替代 GEOIP,%s" % cc,
        "# SOURCE: %s" % API.format(cc=cc),
        "# SYNCED: %s" % stamp,
        "# TOTAL: %d" % len(asns),
    ]
    if extra:
        head.append("# NOTE: %s" % extra)
    return "\n".join(head + [""] + ["IP-ASN,%d" % a for a in sorted(asns)]) + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out", nargs="?", default="ASN-CN.list")
    ap.add_argument("--country", default="CN")
    ap.add_argument("--min-asns", type=int, default=2000,
                    help="低于该数量视为上游异常，拒绝覆盖")
    ap.add_argument("--include-non-routed", action="store_true",
                    help="连 non_routed 一起收（默认只收 routed）")
    ap.add_argument("--from-json", help="本地 RIPE 返回文件（调试用）")
    args = ap.parse_args()

    if args.from_json:
        payload = json.load(open(args.from_json, encoding="utf-8"))
    else:
        payload = fetch(args.country)

    routed, non = parse_asns(payload)
    asns = routed | non if args.include_non_routed else routed
    print("routed %d | non_routed %d | 采用 %d" % (len(routed), len(non), len(asns)))

    if len(asns) < args.min_asns:
        print("ASN 数量异常（%d < %d），拒绝写入" % (len(asns), args.min_asns), file=sys.stderr)
        return 3

    stamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    body = render(asns, args.country, stamp,
                  "只含 routed；AWS/微软/苹果等境外注册 ASN 不在其中，避免把境外地址判成国内")

    if os.path.exists(args.out) and open(args.out, encoding="utf-8").read() == body:
        print("内容无变化")
        return 0
    with open(args.out, "w", encoding="utf-8") as fh:
        fh.write(body)
    print("写入 %s（%d 条）" % (args.out, len(asns)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
