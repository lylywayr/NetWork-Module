#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 Game 清单按「解析落地在中国还是境外」拆成两份。

  GameCN.list   -> 直连（国内游戏平台/CDN）
  GameIntl.list -> 游戏平台（走代理）
  GameCN.dset   -> GameCN.list 的 DOMAIN-SET 版本，Rule 实际引用这个

流程：
  1. 取 Game.list（仓库里的那份，由 build_ios_rules.py 生成）
  2. 并发 DoH 解析每个域名
  3. 解析结果落在国内 IP 段 → CN，其余（含解析失败）→ Intl
  4. 验证：两份合计要与原清单一致，CN 不能为 0，单份不能腰斩

不再依赖任何本地路径，可在 GitHub Actions 直接跑。
"""
import argparse
import concurrent.futures
import ipaddress
import json
import os
import re
import struct
import sys
import urllib.parse
import urllib.request

UA = {"User-Agent": "surge-rules-builder/2.0"}
CN_IPS_URL = "https://raw.githubusercontent.com/17mon/china_ip_list/master/china_ip_list.txt"
DOH = "https://dns.alidns.com/resolve"
WORKERS = 12
TIMEOUT = 6


def fetch_text(url, timeout=120):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")


def load_rules(text):
    """解析规则文件，保留原始行（去掉注释与空行）。"""
    out = []
    for line in text.splitlines():
        s = line.strip()
        if not s or s.startswith(("#", "//")):
            continue
        out.append(s)
    return out


def rule_domain(line):
    """从规则行里取域名；不是域名类规则返回 None。"""
    p = line.split(",")
    if len(p) < 2:
        return None
    if p[0] in ("DOMAIN", "DOMAIN-SUFFIX", "DOMAIN-KEYWORD"):
        return p[1].strip()
    return None


def cn_ranges(text):
    nets = []
    for line in text.splitlines():
        line = line.strip()
        if not line or "/" not in line:
            continue
        try:
            nets.append(ipaddress.ip_network(line, strict=False))
        except ValueError:
            continue
    return nets


def in_cn_ip(ip, nets):
    try:
        addr = ipaddress.ip_address(ip)
    except ValueError:
        return False
    return any(addr in n for n in nets)


def resolve(name):
    """DoH 解析 A 记录，失败返回空列表。"""
    url = "%s?name=%s&type=A" % (DOH, urllib.parse.quote(name.lstrip(".")))
    req = urllib.request.Request(url, headers={"accept": "application/dns-json", **UA})
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
            data = json.loads(r.read().decode("utf-8", "replace"))
    except Exception:  # noqa: BLE001
        return []
    return [a["data"] for a in (data.get("Answer") or []) if a.get("type") == 1]


def classify(line, nets):
    d = rule_domain(line)
    if not d:
        return True  # 非域名规则（IP 等）默认留在 Intl
    # .cn 一律算国内：CI 跑在海外，这些域名常常解析超时，
    # 一旦误分到 Intl 会先于 Rule 里的 DOMAIN-SUFFIX,cn 命中，导致国内游戏绕代理
    if d.lower().endswith(".cn"):
        return True
    for ip in resolve(d):
        if in_cn_ip(ip, nets):
            return True
    return False


def write_list(path, name, rows, note, source):
    head = [
        "# NAME: Game %s（按解析落地拆分）" % name,
        "# SOURCE: %s" % source,
        "# NOTE: %s" % note,
        "# TOTAL: %d" % len(rows),
        "",
    ]
    with open(path, "w", encoding="utf-8") as fh:
        fh.write("\n".join(head + rows) + "\n")


def write_dset(path, rows, source):
    """DOMAIN-SET 版本：DOMAIN-SUFFIX/DOMAIN → .suffix / 精确行。"""
    body = []
    for line in rows:
        p = line.split(",")
        if p[0] == "DOMAIN-SUFFIX":
            body.append("." + p[1].strip())
        elif p[0] == "DOMAIN":
            body.append(p[1].strip())
    head = [
        "# NAME: GameCN（DOMAIN-SET）",
        "# SOURCE: %s" % source,
        "# SYNCED: %s" % __import__("datetime").datetime.now(
            __import__("datetime").timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "# TOTAL: %d" % len(body),
        "",
    ]
    with open(path, "w", encoding="utf-8") as fh:
        fh.write("\n".join(head + body) + "\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default="Surge/Rules/iOS/Game.list", help="Game 清单路径或 URL")
    ap.add_argument("--out-dir", default="Surge/Rules/iOS")
    ap.add_argument("--cn-ips", help="本地国内 IP 段（调试）")
    ap.add_argument("--offline", action="store_true", help="不解析，仅校验输入")
    args = ap.parse_args()

    src = args.game
    text = fetch_text(src) if src.startswith("http") else open(src, encoding="utf-8").read()
    rules = load_rules(text)
    if not rules:
        print("Game 清单为空，终止", file=sys.stderr)
        return 2
    print("Game 清单: %d 条" % len(rules))

    if args.offline:
        print("offline 模式，跳过解析")
        return 0

    cn_text = open(args.cn_ips, encoding="utf-8", errors="replace").read() if args.cn_ips \
        else fetch_text(CN_IPS_URL)
    nets = cn_ranges(cn_text)
    print("国内 IP 段: %d 条" % len(nets))

    with concurrent.futures.ThreadPoolExecutor(max_workers=WORKERS) as ex:
        flags = list(ex.map(lambda l: classify(l, nets), rules))
    cn_rows = [r for r, f in zip(rules, flags) if f]
    intl_rows = [r for r, f in zip(rules, flags) if not f]

    print("CN %d / Intl %d" % (len(cn_rows), len(intl_rows)))

    # --- 验证 ---
    problems = []
    if len(cn_rows) == 0:
        problems.append("CN 一份为空，说明解析全失败或 IP 段不对")
    if len(intl_rows) == 0:
        problems.append("Intl 一份为空，异常")
    if len(cn_rows) + len(intl_rows) != len(rules):
        problems.append("拆分后合计 %d != 原 %d" % (len(cn_rows) + len(intl_rows), len(rules)))
    if problems:
        for p in problems:
            print("  ✗ %s" % p, file=sys.stderr)
        return 4
    print("验证通过")

    # 验证后再追加固定补充：这些条目不受解析结果影响（上游用 regexp/不存在于 DNS）
    EXTRA_INTL = [
        "DOMAIN-SUFFIX,epicgames.com.cn",
    ]
    existing = {r.split(",", 1)[1].strip().lower() for r in intl_rows if "," in r}
    for line in EXTRA_INTL:
        v = line.split(",", 1)[1].strip().lower()
        if v not in existing:
            intl_rows.append(line)
            existing.add(v)

    os.makedirs(args.out_dir, exist_ok=True)
    write_list(os.path.join(args.out_dir, "GameCN.list"), "CN", cn_rows,
               "解析落地在中国大陆 → 直连", src)
    write_list(os.path.join(args.out_dir, "GameIntl.list"), "Intl", intl_rows,
               "解析落地在境外或无解析 → 游戏平台", src)
    write_dset(os.path.join(args.out_dir, "GameCN.dset"), cn_rows, src)
    print("已写入 GameCN.list / GameIntl.list / GameCN.dset")
    return 0


if __name__ == "__main__":
    sys.exit(main())
