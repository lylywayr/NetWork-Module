#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""规则构建：以公开权威源（geosite）为主，聚合源为辅，合并在本仓库内完成。

优先级
1. v2fly/domain-list-community 的 geosite 分类（社区维护的权威域名库，每日更新）
2. Loyalsoldier/v2ray-rules-dat、blackmatrix7、Rabbit-Spec 等聚合源（补 geosite 缺的 IP 段与冷门域名）
3. 剔除 macOS 专有 PROCESS-NAME，做完全去重与后缀收敛

用法：python3 tools/build_ios_rules.py [--check]
"""
import io
import os
import sys
import time
import urllib.request

RAW = "https://raw.githubusercontent.com/{repo}/{branch}/{path}"
V2FLY = "v2fly/domain-list-community"
RABBIT = "Rabbit-Spec/Surge"
BM7 = "blackmatrix7/ios_rule_script"

# 类目 -> 源列表：("geosite", 分类名) / ("rule", repo, branch, path)
SOURCES = {
    "AIGC":        [("geosite", "openai"), ("geosite", "anthropic"), ("geosite", "google-gemini"),
                    ("rule", RABBIT, "Master", "Rules/AIGC.list")],
    "Apple":       [("geosite", "apple"), ("rule", "Loyalsoldier/surge-rules", "release", "apple.txt"),
                    ("rule", BM7, "master", "rule/Surge/Apple/Apple.list"),
                    ("rule", RABBIT, "Master", "Rules/Apple.list")],
    "Telegram":    [("geosite", "telegram"), ("rule", "SukkaW/Surge", "master", "Source/non_ip/telegram.conf"),
                    ("rule", BM7, "master", "rule/Surge/Telegram/Telegram.list")],
    "Twitter":     [("geosite", "twitter"), ("rule", BM7, "master", "rule/Surge/Twitter/Twitter.list")],
    "YouTube":     [("geosite", "youtube"), ("rule", RABBIT, "Master", "Rules/YouTube.list"),
                    ("rule", BM7, "master", "rule/Surge/YouTube/YouTube.list")],
    "Netflix":     [("geosite", "netflix"), ("rule", RABBIT, "Master", "Rules/Netflix.list"),
                    ("rule", BM7, "master", "rule/Surge/Netflix/Netflix.list")],
    "BiliBili":    [("geosite", "bilibili"), ("rule", RABBIT, "Master", "Rules/BiliBili.list"),
                    ("rule", BM7, "master", "rule/Surge/BiliBili/BiliBili.list")],
    "TikTok":      [("geosite", "tiktok"), ("rule", RABBIT, "Master", "Rules/TikTok.list")],
    "Google":      [("geosite", "google"), ("rule", "Loyalsoldier/surge-rules", "release", "google.txt"),
                    ("rule", RABBIT, "Master", "Rules/Google.list")],
    "Gemini":      [("geosite", "google-gemini"), ("rule", BM7, "master", "rule/Surge/Gemini/Gemini.list")],
    "GitHub":      [("geosite", "github"), ("rule", BM7, "master", "rule/Surge/GitHub/GitHub.list")],
    "Microsoft":   [("geosite", "microsoft"), ("rule", "Loyalsoldier/surge-rules", "release", "microsoft.txt"),
                    ("rule", BM7, "master", "rule/Surge/Microsoft/Microsoft.list")],
    "Game":        [("geosite", "steam"), ("geosite", "epicgames"), ("geosite", "blizzard"),
                    ("geosite", "nintendo"), ("geosite", "playstation"), ("geosite", "riot"),
                    ("rule", RABBIT, "Master", "Rules/Game.list")],
    "GlobalMedia": [("geosite", "disney"), ("geosite", "hbo"), ("geosite", "primevideo"),
                    ("rule", BM7, "master", "rule/Surge/GlobalMedia/GlobalMedia.list"),
                    ("rule", RABBIT, "Master", "Rules/GlobalMedia.list")],
}


# 合并后必须命中的关键域名（任一即可），防空清单/错配上游静默写入
KEY_DOMAINS = {
    "AIGC":        ["openai.com", "anthropic.com", "claude.ai"],
    "Apple":       ["apple.com", "icloud.com"],
    "Telegram":    ["telegram.org", "t.me"],
    "Twitter":     ["twitter.com", "x.com", "twimg.com"],
    "YouTube":     ["youtube.com", "googlevideo.com"],
    "Netflix":     ["netflix.com", "nflxvideo.net"],
    "BiliBili":    ["bilibili.com", "hdslb.com"],
    "TikTok":      ["tiktok.com", "tiktokcdn.com"],
    "Google":      ["google.com", "googleapis.com"],
    "Gemini":      ["gemini", "google"],
    "GitHub":      ["github.com", "githubusercontent.com"],
    "Microsoft":   ["microsoft.com", "windows.com", "office.com"],
    "Game":        ["steam", "epicgames", "blizzard", "nintendo", "playstation", "riot"],
    "GlobalMedia": ["netflix.com", "disney", "hbo", "primevideo", "spotify.com"],
}


# 不该出现在该类清单里的域名（明显串类），用于「不属于」校验
FORBIDDEN_DOMAINS = {
    "Apple":       ["google.com", "microsoft.com", "telegram.org"],
    "Google":      ["apple.com", "microsoft.com", "netflix.com"],
    "Microsoft":   ["apple.com", "google.com"],
    "Telegram":    ["google.com", "apple.com"],
    "Twitter":     ["apple.com", "telegram.org", "youtube.com"],
    "YouTube":     ["netflix.com", "spotify.com"],
    "Netflix":     ["youtube.com", "spotify.com", "bilibili.com"],
    "BiliBili":    ["youtube.com", "netflix.com", "tiktok.com"],
    "TikTok":      ["youtube.com", "netflix.com", "bilibili.com"],
    "GitHub":      ["apple.com", "netflix.com"],
    "GlobalMedia": ["bilibili.com", "taobao.com"],
    # AIGC 不能混入国内站（国内 AI 应留 ChinaDomains 直连）：deepseek.com / kimi.com / chatglm.cn / minimaxi.com / moonshot.cn / doubao.com / tongyi.aliyun.com
    "AIGC":        ["taobao.com", "bilibili.com", "deepseek.com", "kimi.com", "chatglm.cn", "minimaxi.com", "moonshot.cn", "doubao.com", "tongyi.aliyun.com"],
}


def check_forbidden(name, rules):
    """返回不该出现的域名列表；空表示通过。"""
    want = FORBIDDEN_DOMAINS.get(name)
    if not want:
        return []
    blob = "\n".join(str(r).lower() for r in rules)
    return [w for w in want if ("suffix," + w) in blob or ("domain," + w) in blob]


def check_anchors(name, rules):
    """合并结果里至少要出现一个该类的关键域名，否则视为数据异常。"""
    want = KEY_DOMAINS.get(name)
    if not want:
        return []
    blob = "\n".join(str(r).lower() for r in rules)
    hit = [w for w in want if w in blob]
    return [] if hit else want


# 上游清单覆盖不到的固定补充（v2fly 用 regexp 表达、Surge 不支持正则的条目，
# 以及必须早于 DOMAIN-SUFFIX,cn 命中的中国区域名）
EXTRA = {
    # AIGC：国内厂商的国际站（锁国区，需走海外 AI 组）；国内站不在这里，仍由 ChinaDomains 直连
    "AIGC":    ["DOMAIN-SUFFIX,hey-momo.com",
                "DOMAIN-SUFFIX,qwen.ai",
                "DOMAIN-SUFFIX,qwenlm.ai",
                "DOMAIN-SUFFIX,z.ai"],
    "Game":    ["DOMAIN-SUFFIX,epicgames-download1.akamaized.net",
                "DOMAIN-SUFFIX,epicgames.com.edgesuite.net"],
    "Twitter": ["DOMAIN-SUFFIX,x.com.cn",
                "DOMAIN-SUFFIX,twitter.com.cn",
                "DOMAIN-SUFFIX,twimg.com.cn"],
}


DROP_TYPES = {"PROCESS-NAME"}
MIN_RULES = 10

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                       "Surge", "Rules", "iOS")


def url_of(kind, *args):
    if kind == "geosite":
        return RAW.format(repo=V2FLY, branch="master", path=f"data/{args[0]}")
    repo, branch, path = args
    return RAW.format(repo=repo, branch=branch, path=path)


def fetch(url, retries=4):
    last = None
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "build-rules/3.0"})
            with urllib.request.urlopen(req, timeout=30) as r:
                data = r.read().decode("utf-8", "replace")
            time.sleep(1.0)
            return data
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(2 ** i)
    print(f"    ! 下载失败 {url}: {last}")
    return None


def parse_geosite(text):
    """v2ray domain-list 格式：domain:/full:/keyword:/regexp:/include:
    返回 (规则, include 列表)。"""
    rules, includes = [], []
    for line in text.split("\n"):
        s = line.strip()
        if not s or s.startswith("#"):
            continue
        # v2fly 新版数据是裸域名列表，可能带 " @attr" 属性或行内注释
        if " #" in s:
            s = s.split(" #", 1)[0].strip()
        if " @" in s:
            s = s.split(" @", 1)[0].strip()
        if not s:
            continue
        if s.startswith("domain:"):
            rules.append(("DOMAIN-SUFFIX", s[7:].lower()))
        elif s.startswith("full:"):
            rules.append(("DOMAIN", s[5:].lower()))
        elif s.startswith("keyword:"):
            rules.append(("DOMAIN-KEYWORD", s[8:].lower()))
        elif s.startswith("include:"):
            includes.append(s[8:].strip())
        elif ":" in s:
            continue  # regexp: 等，Surge 不支持正则域名
        elif "." in s:
            rules.append(("DOMAIN-SUFFIX", s.lower()))
    return rules, includes


def parse_surge(text):
    rules = []
    for line in text.split("\n"):
        s = line.strip()
        if not s or s.startswith("#") or s.startswith("//"):
            continue
        if "," not in s:
            d = s[1:].lower() if s.startswith(".") else s.lower()
            if "." in d:
                rules.append(("DOMAIN-SUFFIX",
                              d if not d.endswith(".cn") or True else d))
            continue
        parts = [p.strip() for p in s.split(",")]
        t = parts[0].upper()
        if t in DROP_TYPES or len(parts) < 2:
            continue
        # Surge 里不带策略的规则集格式：DOMAIN-SUFFIX,example.com
        rules.append((t, parts[1].lower()))
    return rules


def dedupe(rules):
    seen, uniq = set(), []
    for t, v in rules:
        if (t, v) in seen:
            continue
        seen.add((t, v))
        uniq.append((t, v))
    suffixes = {v for t, v in uniq if t == "DOMAIN-SUFFIX"}
    out = []
    for t, v in uniq:
        p = v.split(".")
        covered = any(".".join(p[i:]) in suffixes for i in range(1, len(p)))
        if t == "DOMAIN" and covered:
            continue
        if t == "DOMAIN-SUFFIX" and covered:
            continue
        out.append((t, v))
    return out


def build_category(name, sources):
    merged, contrib = [], {}
    # 公开权威源是必须的；仓内旧文件作为额外的低优先级源，上游临时抽风时不会掉覆盖。
    # 上一条目被上游删除后会残留，因此合并后必须过「缺失 / 不属于」两道校验。
    existing = os.path.join(OUT_DIR, f"{name}.list")
    if os.path.exists(existing):
        prev = parse_surge(io.open(existing, encoding="utf-8").read())
        if prev:
            contrib["repo:previous"] = len(prev)
            merged.extend(prev)
    for src in sources:
        u = url_of(*src)
        text = fetch(u)
        if not text:
            continue
        if src[0] == "geosite":
            rules, includes = parse_geosite(text)
            # 展开 include（最多两层），补回分类里引用到的其它分类
            seen_inc = set()
            queue = [(i, 1) for i in includes]
            while queue:
                inc, depth = queue.pop(0)
                if inc in seen_inc or depth > 2:
                    continue
                seen_inc.add(inc)
                sub = fetch(url_of("geosite", inc))
                if not sub:
                    continue
                r2, inc2 = parse_geosite(sub)
                rules.extend(r2)
                queue += [(i, depth + 1) for i in inc2]
        else:
            rules = parse_surge(text)
        if len(rules) < 5:
            print(f"    ! {src[0]} {src[-1]} 仅 {len(rules)} 条，跳过")
            continue
        contrib[f"{src[0]}:{src[-1] if src[0] != 'geosite' else src[1]}"] = len(rules)
        merged.extend(rules)
    final = dedupe(merged)
    for line in EXTRA.get(name, []):
        t, v = line.split(",", 1)
        final.append((t.strip().upper(), v.strip().lower()))
    final = dedupe(final)
    if len(final) < MIN_RULES:
        print(f"    ! 合并后仅 {len(final)} 条，低于下限 {MIN_RULES}")
        return None, contrib, False
    miss = check_anchors(name, final)
    if miss:
        print(f"    ! 关键域名缺失 {miss}，拒绝写入")
        return None, contrib, False
    bad = check_forbidden(name, final)
    if bad:
        print(f"    ! 混入不属于该类的域名 {bad}，拒绝写入")
        return None, contrib, False
    # 有两个以上来源成功时，合并结果可信，不再拿旧文件比大小
    return final, contrib, len(contrib) >= 2


def write(name, final, contrib, urls, check_only, trust=False):
    body = [
        f"# NAME: {name}（geosite 优先 · 多源合并 · iOS 可用版）",
        f"# SOURCES: {' | '.join(urls)}",
        f"# CONTRIB: {' | '.join(f'{k}={v}' for k, v in contrib.items())}",
        f"# SYNCED: {time.strftime('%Y-%m-%d %H:%M:%S %z')}",
        "# NOTE: 已剔除 PROCESS-NAME，做完全去重与后缀收敛；regexp/include 条目跳过。",
        f"# TOTAL: {len(final)}",
        "",
    ]
    text = "\n".join(body + [f"{t},{v}" for t, v in final]) + "\n"
    path = os.path.join(OUT_DIR, f"{name}.list")
    old = io.open(path, encoding="utf-8").read() if os.path.exists(path) else ""
    old_n = sum(1 for l in old.split("\n") if l and not l.startswith("#"))
    if (not trust) and old_n and len(final) < old_n * 0.5:
        print(f"    ! {name} 新结果 {len(final)} 条不足旧文件 {old_n} 条的一半，保留旧文件")
        return 0
    if old.split("\n", 6)[6:] == text.split("\n", 6)[6:]:
        print(f"无变化 {name:12s} {len(final):5d} 条")
        return 0
    print(f"更新   {name:12s} {len(final):5d} 条  {contrib}")
    if not check_only:
        io.open(path, "w", encoding="utf-8").write(text)
    return 1






def main():
    check_only = "--check" in sys.argv
    args = [a for a in sys.argv[1:] if not a.startswith("-")]
    only = next((k for k in SOURCES if k.upper() == args[0].upper()), None) if args else None
    if args and not only:
        print(f"未知清单：{only}；可选：{', '.join(SOURCES)}", file=sys.stderr)
        return 2
    os.makedirs(OUT_DIR, exist_ok=True)
    changed = 0
    for name, sources in SOURCES.items():
        if only and name != only:
            continue
        final, contrib, trust = build_category(name, sources)
        if final is None:
            print(f"    ! {name} 合并结果过少，保留旧文件")
            continue
        changed += write(name, final, contrib, [url_of(*s) for s in sources], check_only, trust)
    print(f"\n变更 {changed} 个文件" + ("（--check，未写入）" if check_only else ""))


if __name__ == "__main__":
    main()
