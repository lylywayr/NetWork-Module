#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 Surge/Rules/iOS 的规则清单转成 Stash 规则集（Stash/Rules）。

一个清单 → 一个 `<名称>.list`，behavior 由内容决定：

- 纯域名清单（只有 DOMAIN / DOMAIN-SUFFIX，或源是 .dset）→ behavior: domain, format: text
    DOMAIN-SUFFIX,x → +.x；DOMAIN,x → x
- 纯 IP 清单（只有 IP-CIDR / IP-CIDR6）→ behavior: ipcidr, format: text
    只写 CIDR，一行一条
- 其余（域名 + IP + 关键词 / ASN / UA 混写）→ behavior: classical, format: text
    规则整行照抄（Stash 的 classical 支持「任意规则类型」，域名和 IP 可以放在同一个规则集里）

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

DOMAIN_TYPES = {"DOMAIN", "DOMAIN-SUFFIX"}
IP_TYPES = {"IP-CIDR", "IP-CIDR6"}


def parse_list(text):
    """解析 Surge RULE-SET .list → (规则行列表, 坏行列表)。

    规则行保留原始类型与值（去掉行尾 @标注），顺序不变。
    """
    rows, bad = [], []
    for raw in text.splitlines():
        s = raw.strip()
        if not s or s.startswith(("#", "//", ";")):
            continue
        if " @" in s:  # Surge 规则集标注：@cn / @ads @telemetry
            s = s.split(" @", 1)[0].strip()
        if not s:
            continue
        t = s.split(",", 1)[0].strip().upper()
        if t in ("OR", "AND", "NOT"):
            # 逻辑规则整行保留；括号不配对视为源清单损坏，跳过
            if s.count("(") != s.count(")") or "))" not in s:
                bad.append(s)
            else:
                rows.append(("LOGIC", s))
            continue
        parts = [p.strip() for p in s.split(",")]
        if len(parts) < 2 or not parts[1]:
            bad.append(s)
            continue
        rows.append((t, f"{t},{parts[1]}"))
    return rows, bad


def parse_dset(text):
    """Surge DOMAIN-SET：`.x` = 后缀（含自身），`x` = 精确。返回 (suffix, exact, bad)。"""
    suffix, exact, bad = [], [], []
    for raw in text.splitlines():
        s = raw.strip()
        if not s or s.startswith(("#", "//", ";")):
            continue
        if s.startswith("."):
            d = s[1:].strip().lower()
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
    """去重 + 后缀收敛：被 DOMAIN-SUFFIX 覆盖的 DOMAIN 丢掉。"""
    seen, suf = set(), []
    for d in suffix:
        if d not in seen:
            seen.add(d)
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
        suffix, exact = dedupe_domain(suffix, exact)
        behavior = "domain"
        lines = [f"+.{d}" for d in suffix] + exact
    else:
        rows, bad = parse_list(text)
        types = {t for t, _ in rows}
        if rows and types <= DOMAIN_TYPES:
            suffix = [v.split(",", 1)[1].lower() for t, v in rows if t == "DOMAIN-SUFFIX"]
            exact = [v.split(",", 1)[1].lower() for t, v in rows if t == "DOMAIN"]
            suffix, exact = dedupe_domain(uniq(suffix), exact)
            behavior = "domain"
            lines = [f"+.{d}" for d in suffix] + exact
        elif rows and types <= IP_TYPES:
            behavior = "ipcidr"
            lines = uniq([v.split(",", 1)[1] for _, v in rows])
        else:
            behavior = "classical"
            lines = uniq([v for _, v in rows])

    head = [
        f"# NAME: {name}（Stash 规则集 · {behavior}）",
        f"# SOURCE: Surge/Rules/iOS/{os.path.basename(src)}（同源，改一处要同步另一处）",
        f"# BEHAVIOR: {behavior} · FORMAT: text",
        f"# SYNCED: {time.strftime('%Y-%m-%d %H:%M:%S %z')}",
        f"# TOTAL: {len(lines)}",
        "",
    ]
    body = "\n".join(head + lines) + "\n"
    path = os.path.join(OUT, f"{name}.list")
    old = io.open(path, encoding="utf-8").read() if os.path.exists(path) else ""
    # 比对正文（忽略 SYNCED 行）判断有无变化
    strip = lambda t: [l for l in t.splitlines() if not l.startswith("# SYNCED")]
    if strip(old) == strip(body):
        return 0
    if CHECK_ONLY:
        print(f"  有变化 {name}.list{'':<18} {behavior:9s} {len(lines):5d} 条")
    else:
        io.open(path, "w", encoding="utf-8").write(body)
        print(f"  更新   {name}.list{'':<18} {behavior:9s} {len(lines):5d} 条")
    if bad:
        print(f"  ! {name}: 跳过 {len(bad)} 条无法解析的行，例：{bad[0][:60]!r}")
    return 1


CHECK_ONLY = "--check" in sys.argv


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("-")]
    if not os.path.isdir(SRC):
        print("找不到 Surge/Rules/iOS")
        return 1
    stems = sorted(
        os.path.splitext(f)[0]
        for f in os.listdir(SRC)
        if f.endswith((".list", ".dset"))
    )
    names = []
    for n in stems:
        if n not in names:
            names.append(n)
    if args:
        low = {n.lower(): n for n in names}
        names = [low.get(a.lower()) for a in args]
        if None in names:
            print("未知清单，可选：" + ", ".join(sorted(low.values())), file=sys.stderr)
            return 2
    os.makedirs(OUT, exist_ok=True)
    changed = 0
    for n in names:
        changed += build_one(n)
    print(f"\n变更 {changed} 个文件" + ("（--check，未写入）" if CHECK_ONLY else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
