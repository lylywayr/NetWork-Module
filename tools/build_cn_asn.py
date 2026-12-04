#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成「中国 IP 所属 ASN」规则集，供 Surge 用 IP-ASN 规则替代 GEOIP,CN。

流程（前 → 后）：

  1. 拉源：三个公开权威源并行可用，**有几个拉几个**，失败的直接跳过，不设单源门槛
       · RIPE Stat country-asns（resource=CN, lod=1）的 routed 列表
       · APNIC delegated 的 |CN|asn| 记录
       · ip2asn 的 IP→ASN 映射 × 国内 IP 段（从「谁在宣告中国地址」反推）
  2. 合并去重
  3. 验证最终结果
       · 是否缺失：关键 ASN 在不在、总数够不够、相对上一版有没有腰斩
       · 是否有不属于的：AWS/微软/苹果这类境外 ASN 混进来没有
  4. 验证通过才写文件；不通过保留旧文件并返回非零

用法：
  python3 tools/build_cn_asn.py [输出路径]
  python3 tools/build_cn_asn.py --validate-only [文件]   # 只校验，不联网
"""
import argparse
import bisect
import gzip
import io
import ipaddress
import json
import os
import re
import sys
import urllib.request
from collections import defaultdict
from datetime import datetime, timezone

UA = {"User-Agent": "surge-rules-builder/2.1"}

RIPE_API = "https://stat.ripe.net/data/country-asns/data.json?resource={cc}&lod=1"
APNIC_URL = "https://ftp.apnic.net/apnic/stats/apnic/delegated-apnic-latest"
IP2ASN_URL = "https://iptoasn.com/data/ip2asn-v4-u32.tsv.gz"
CN_IPS_URL = "https://raw.githubusercontent.com/17mon/china_ip_list/master/china_ip_list.txt"

# ---- 验证用的名单 ----
# 缺失检查：三大运营商 + 铁通 + 联通骨干，任一不在就说明数据源出问题
MUST_HAVE = {4134, 4837, 9808, 4812, 4808}
# 不属于检查：在中国有 PoP 但注册国在境外。收进来会把全球地址判成国内直连
MUST_EXCLUDE = {16509, 8075, 714, 15169, 13335, 2914, 9318, 4249}
# 缺失检查：总量下限
MIN_TOTAL = 3000


def fetch(url, timeout=240, gz=False):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        data = r.read()
    return data if gz else data.decode("utf-8", "replace")


# ---------- 源 1：RIPE Stat ----------

def src_ripe(cc, payload=None):
    if payload is None:
        payload = json.loads(fetch(RIPE_API.format(cc=cc)))
    countries = (payload.get("data") or {}).get("countries") or []
    if not countries:
        raise ValueError("没有 countries 字段")
    return {int(x) for x in re.findall(r"AsnSingle\((\d+)\)", countries[0].get("routed") or "")}


# ---------- 源 2：APNIC delegated ----------

def src_apnic(cc, text=None):
    if text is None:
        text = fetch(APNIC_URL, timeout=300)
    out = set()
    for line in text.splitlines():
        p = line.split("|")
        if len(p) > 3 and p[1] == cc and p[2] == "asn":
            try:
                out.add(int(p[3]))
            except ValueError:
                continue
    return out


# ---------- 源 3：ip2asn × 国内 IP 段 ----------

def _cn_ranges(text):
    out = []
    for line in text.splitlines():
        line = line.strip()
        if not line or "/" not in line:
            continue
        try:
            n = ipaddress.ip_network(line, strict=False)
        except ValueError:
            continue
        out.append((int(n.network_address), int(n.broadcast_address)))
    out.sort()
    return out


def src_bgp(cn_text, ip2asn_gz):
    """返回 (ASN 集合, {asn: [国内IP数, 境外IP数]})。

    只收「宣告了国内地址且国内占多数」的 ASN——不加这个过滤会把
    AWS(16509)、微软(8075)、苹果(714) 这类收进来，全球地址都会被判成国内。
    """
    cn = _cn_ranges(cn_text)
    if not cn:
        return set(), {}
    starts = [c[0] for c in cn]

    def in_cn(s, e):
        i = bisect.bisect_right(starts, e) - 1
        while i >= 0 and cn[i][1] >= s:
            if cn[i][0] <= e and cn[i][1] >= s:
                return True
            i -= 1
        return False

    stat = defaultdict(lambda: [0, 0])
    with gzip.GzipFile(fileobj=io.BytesIO(ip2asn_gz)) as fh:
        for raw in fh:
            p = raw.decode("utf-8", "replace").rstrip("\n").split("\t")
            if len(p) < 3:
                continue
            try:
                s, e, a = int(p[0]), int(p[1]), int(p[2])
            except ValueError:
                continue
            if a <= 0:
                continue
            stat[a][0 if in_cn(s, e) else 1] += e - s + 1

    asns = {a for a, (c, f) in stat.items() if c > 0 and c >= f}
    return asns, stat


# ---------- 合并 ----------

def merge(ripe, apnic, bgp, stat=None):
    """三源并集。APNIC 独有的只在「没宣告过」或「国内有宣告」时收。"""
    out = set(ripe) | set(bgp)
    for a in apnic - out:
        if stat:
            cn_ip, foreign_ip = stat.get(a, (0, 0))
            if cn_ip == 0 and foreign_ip > 0:
                continue  # 注册在 CN 却只宣告境外，排除
        out.add(a)
    return out


# ---------- 验证 ----------

def validate(asns, prev_count=0):
    """返回问题列表；空表示通过。"""
    problems = []

    # 缺失
    miss = sorted(MUST_HAVE - asns)
    if miss:
        problems.append("缺失关键 ASN: %s" % miss)
    if len(asns) < MIN_TOTAL:
        problems.append("总数 %d < 下限 %d" % (len(asns), MIN_TOTAL))
    if prev_count and len(asns) < prev_count * 0.5:
        problems.append("相对上一版腰斩：%d -> %d" % (prev_count, len(asns)))

    # 不属于
    bad = sorted(MUST_EXCLUDE & asns)
    if bad:
        problems.append("混入境外 ASN（会把全球地址判成国内）: %s" % bad)

    return problems


def count_existing(path):
    if not os.path.exists(path):
        return 0
    with open(path, encoding="utf-8") as fh:
        return sum(1 for l in fh if l.startswith("IP-ASN,"))


def render(asns, cc, stamp, stats, prev_count):
    head = [
        "# NAME: ASN-%s（%s 归属 / 在 %s 宣告的 ASN）" % (cc, cc, cc),
        "# DESC: 多源合并去重后校验生成，可替代 GEOIP,%s" % cc,
        "# SOURCES: RIPE Stat country-asns (routed) | APNIC delegated | ip2asn x 国内 IP 段",
        "# STATS: %s" % stats,
        "# SYNCED: %s" % stamp,
        "# TOTAL: %d" % len(asns),
        "# PREV: %s" % (prev_count or "-"),
        "# CHECK: 缺 %s 即拒绝；含 %s 即拒绝" % (sorted(MUST_HAVE), sorted(MUST_EXCLUDE)),
        "",
    ]
    return "\n".join(head + ["IP-ASN,%d" % a for a in sorted(asns)]) + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out", nargs="?", default="ASN-CN.list")
    ap.add_argument("--country", default="CN")
    ap.add_argument("--validate-only", action="store_true", help="只校验现有文件，不联网")
    ap.add_argument("--ripe-json", help="本地 RIPE 返回（调试）")
    ap.add_argument("--apnic", help="本地 APNIC 文件（调试）")
    ap.add_argument("--ip2asn", help="本地 ip2asn gz（调试）")
    ap.add_argument("--cn-ips", help="本地国内 IP 段（调试）")
    args = ap.parse_args()

    prev = count_existing(args.out)

    if args.validate_only:
        cur = set()
        if os.path.exists(args.out):
            with open(args.out, encoding="utf-8") as fh:
                for l in fh:
                    if l.startswith("IP-ASN,"):
                        try:
                            cur.add(int(l.split(",")[1]))
                        except (IndexError, ValueError):
                            pass
        problems = validate(cur, prev)
        print("校验 %s：%d 条" % (args.out, len(cur)))
        for p in problems:
            print("  ✗ %s" % p)
        if not problems:
            print("  ✓ 通过")
        return 0 if not problems else 4

    # --- 1. 拉源：有几个拉几个 ---
    got = {}

    def try_src(name, fn):
        try:
            v = fn()
            got[name] = v
            print("%-6s %s" % (name, "ok"))
        except Exception as e:  # noqa: BLE001
            print("%-6s 跳过：%s" % (name, str(e)[:60]))

    try_src("ripe", lambda: src_ripe(
        args.country,
        json.load(open(args.ripe_json, encoding="utf-8")) if args.ripe_json else None))

    try_src("apnic", lambda: src_apnic(
        args.country,
        open(args.apnic, encoding="utf-8", errors="replace").read() if args.apnic else None))

    bgp_result = {}

    def do_bgp():
        cn_text = open(args.cn_ips, encoding="utf-8", errors="replace").read() if args.cn_ips \
            else fetch(CN_IPS_URL, timeout=120)
        ip2asn = open(args.ip2asn, "rb").read() if args.ip2asn else fetch(IP2ASN_URL, timeout=300, gz=True)
        a, s = src_bgp(cn_text, ip2asn)
        bgp_result["stat"] = s
        return a

    try_src("bgp", do_bgp)

    if not got:
        print("一个源都没拉到，终止", file=sys.stderr)
        return 2
    for k, v in got.items():
        print("   %-6s %d 个 ASN" % (k, len(v)))

    # --- 2. 合并去重 ---
    asns = merge(got.get("ripe", set()), got.get("apnic", set()),
                 got.get("bgp", set()), bgp_result.get("stat"))
    print("合并去重: %d" % len(asns))

    # --- 3. 验证 ---
    problems = validate(asns, prev)
    if problems:
        for p in problems:
            print("  ✗ %s" % p, file=sys.stderr)
        print("验证未通过，保留旧文件", file=sys.stderr)
        return 4
    print("验证通过")

    # --- 4. 生成 ---
    stats = " | ".join("%s %d" % (k, len(v)) for k, v in got.items()) + " | merged %d" % len(asns)
    stamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    body = render(asns, args.country, stamp, stats, prev)

    if os.path.exists(args.out) and open(args.out, encoding="utf-8").read() == body:
        print("内容无变化")
        return 0
    with open(args.out, "w", encoding="utf-8") as fh:
        fh.write(body)
    print("写入 %s（%d 条）" % (args.out, len(asns)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
