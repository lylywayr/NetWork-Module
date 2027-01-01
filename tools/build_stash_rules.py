#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 Surge/Rules/iOS 的规则清单转成 Stash 规则集（Stash/Rules）。

Stash 的 rule-provider 按 behavior 分三类，匹配性能 / 内存占用差别很大
（官方「编写高效的配置文件」：domain / ipcidr 有索引，classical 只能顺序匹配）：

- <名称>.domain.list  behavior: domain     format: text   DOMAIN → 精确域名，DOMAIN-SUFFIX → +.域名
- <名称>.ip.list      behavior: ipcidr     format: text   纯 CIDR（IPv4 / IPv6 混放）
- <名称>.misc.list    behavior: classical  format: text   其余规则（DOMAIN-KEYWORD / IP-ASN / USER-AGENT / DOMAIN-WILDCARD / 逻辑规则）

源清单里的 Surge 标注（行尾 ` @cn`、` @ads @telemetry`）会去掉；损坏的规则行跳过。

用法：
  python3 tools/build_stash_rules.py [--check] [名称 ...]
"""
import io
import os
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "Surge", "Rules", "iOS")
OUT = os.path.join(ROOT, "Stash", "Rules")

# 源文件名（去后缀）→ 输出名；默认同名
RENAME = {}
# 不转换的源（拆分用中间产物）
SKIP = set()


def parse_list(text):
    """解析 Surge RULE-SET .list → (domain_suffix, domain_exact, ip, misc, bad)。"""
    suffix, exact, ip, misc, bad = [], [], [], [], []
    for raw in text.splitlines():
        s = raw.strip()
        if not s or s.startswith(("#", "//", ";")):
            continue
        # Surge 规则集标注：行尾 ` @cn` / ` @ads @telemetry`
        if " @" in s:
            s = s.split(" @", 1)[0].strip()
        if not s:
            continue
        t = s.split(",", 1)[0].strip().upper()
        if t in ("OR", "AND", "NOT"):
            # 逻辑规则整行保留；括号不配对视为源清单损坏，跳过
            if s.count("(") != s.count(")") or "))" not in s:
                bad.append(s)
            else:
                misc.append(s)
            continue
        parts = [p.strip() for p in s.split(",")]
        if len(parts) < 2 or not parts[1]:
            bad.append(s)
            continue
        v = parts[1]
        if t == "DOMAIN-SUFFIX":
            suffix.append(v.lower())
        elif t == "DOMAIN":
            exact.append(v.lower())
        elif t in ("IP-CIDR", "IP-CIDR6"):
            ip.append(v)
        elif t in ("DOMAIN-KEYWORD", "DOMAIN-WILDCARD", "IP-ASN", "USER-AGENT", "PROCESS-NAME"):
            misc.append(f"{t},{v}")
        else:
            # 未知类型：整行原样进 misc，交给 Stash 解析
            misc.append(s)
    return suffix, exact, ip, misc, bad


def parse_dset(text):
    """解析 Surge DOMAIN-SET .dset：`.x` = 后缀（含自身），`x` = 精确。"""
    suffix, exact, bad = [], [], []
    for raw in text.splitlines():
        s = raw.strip()
        if not s or s.startswith(("#", "//", ";")):
            continue
        if s.startswith("."):
            d = s[1:].strip().lower()
            # 单标签后缀合法（.cn / .taobao / .xn--fiqs8s）
            if d and " " not in d:
                suffix.append(d)
            else:
                bad.append(s)
        else:
            d = s.lower()
            if d and " " not in d:
                exact.append(d)
            else:
                bad.append(s)
    return suffix, exact, bad


def dedupe_domain(suffix, exact):
    """去重 + 后缀收敛：已被 DOMAIN-SUFFIX 覆盖的 DOMAIN 丢掉。"""
    seen_s, suf = set(), []
    for d in suffix:
        if d not in seen_s:
            seen_s.add(d)
            suf.append(d)
    cov = set(suf)
    seen_e, ex = set(), []
    for d in exact:
        if d in seen_e or d in cov:
            continue
        parts = d.split(".")
        if any(".".join(parts[i:]) in cov for i in range(1, len(parts))):
            continue
        seen_e.add(d)
        ex.append(d)
    return suf, ex


def uniq(seq):
    seen, out = set(), []
    for x in seq:
        if x not in seen:
            seen.add(x)
            out.append(x)
    return out


def build_one(name):
    src = None
    for ext in (".list", ".dset"):
        p = os.path.join(SRC, name + ext)
        if os.path.exists(p):
            src = p
            break
    if src is None:
        print(f"  ! {name}: Surge/Rules/iOS 里没有对应清单")
        return 0
    text = io.open(src, encoding="utf-8").read()
    bad = []
    if src.endswith(".dset"):
        suffix, exact, bad = parse_dset(text)
        ip, misc = [], []
    else:
        suffix, exact, ip, misc, bad = parse_list(text)
    suffix, exact = dedupe_domain(suffix, exact)
    ip = uniq(ip)
    misc = uniq(misc)

    files = {}
    if suffix or exact:
        lines = [f"+.{d}" for d in suffix] + exact
        files[f"{name}.domain.list"] = lines
    if ip:
        files[f"{name}.ip.list"] = ip
    if misc:
        files[f"{name}.misc.list"] = misc

    changed = 0
    for fn, lines in files.items():
        behavior = fn.rsplit(".", 2)[-2]  # domain / ip / misc
        head = [
            f"# NAME: {name}（Stash 规则集 · {behavior}）",
            f"# SOURCE: Surge/Rules/iOS/{os.path.basename(src)}（同源，改一处要同步另一处）",
            f"# BEHAVIOR: {'ipcidr' if behavior == 'ip' else ('classical' if behavior == 'misc' else 'domain')} · FORMAT: text",
            f"# SYNCED: {time.strftime('%Y-%m-%d %H:%M:%S %z')}",
            f"# TOTAL: {len(lines)}",
            "",
        ]
        body = "\n".join(head + lines) + "\n"
        path = os.path.join(OUT, fn)
        old = io.open(path, encoding="utf-8").read() if os.path.exists(path) else ""
        # 比对正文（去掉 SYNCED 行）判断是否有变化
        strip = lambda t: [l for l in t.splitlines() if not l.startswith("# SYNCED")]
        if strip(old) == strip(body):
            continue
        changed += 1
        if CHECK_ONLY:
            print(f"  有变化 {fn:28s} {len(lines):5d} 条")
        else:
            io.open(path, "w", encoding="utf-8").write(body)
            print(f"  更新   {fn:28s} {len(lines):5d} 条")
    if bad:
        print(f"  ! {name}: 跳过 {len(bad)} 条无法解析的行，例：{bad[0][:60]!r}")
    return changed


CHECK_ONLY = "--check" in sys.argv


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("-")]
    if not os.path.isdir(SRC):
        print("找不到 Surge/Rules/iOS")
        return 1
    names = sorted(
        os.path.splitext(f)[0]
        for f in os.listdir(SRC)
        if f.endswith((".list", ".dset")) and os.path.splitext(f)[0] not in SKIP
    )
    if args:
        low = {n.lower(): n for n in names}
        names = [low.get(a.lower()) for a in args]
        if None in names:
            print("未知清单，可选：" + ", ".join(sorted(low.values())), file=sys.stderr)
            return 2
    os.makedirs(OUT, exist_ok=True)
    changed = 0
    for n in names:
        changed += build_one(RENAME.get(n, n))
    print(f"\n变更 {changed} 个文件" + ("（--check，未写入）" if CHECK_ONLY else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
