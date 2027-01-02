#!/usr/bin/env python3
"""生成 mihomo / Nikki 用的规则集。

现阶段：直接取 blackmatrix7 的 Clash 规则（成熟、按服务分类齐全）。
以后切换：把 UPSTREAM 换成从本仓 Surge 列表转换，调用方不用改。
"""
import os, sys, urllib.request, urllib.error, argparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "Surge", "Rules", "mihomo")
BASE = ("https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/"
        "master/rule/Clash/{n}/{n}.yaml")

# 本仓清单名 -> 上游 Clash 规则名
MAP = {
    "Telegram": "Telegram",
    "Twitter": "Twitter",
    "Apple": "Apple",
    "YouTube": "YouTube",
    "Netflix": "Netflix",
    "TikTok": "TikTok",
    "BiliBili": "BiliBili",
    "Gemini": "Gemini",
    "Google": "Google",
    "AIGC": "OpenAI",
    "GameIntl": "Game",
    "GitHub": "GitHub",
    "Microsoft": "Microsoft",
    "GlobalMedia": "GlobalMedia",
}

# 低于这个条数就判定异常，不覆盖旧文件
MIN_RULES = {"AIGC": 20, "Gemini": 5, "TikTok": 5, "Telegram": 5, "GitHub": 20, "Twitter": 10}

# 与 build_ios_rules.py 的 EXTRA 对齐：国内厂商国际站（锁国区）归入海外 AI
EXTRA = {
    "AIGC": ["DOMAIN-SUFFIX,qwen.ai", "DOMAIN-SUFFIX,qwenlm.ai", "DOMAIN-SUFFIX,z.ai"],
}

UA = "Mozilla/5.0 (compatible; NetWork-Module build)"


def fetch(url, timeout=60):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def build(name, check_only=False):
    up = MAP.get(name)
    if not up:
        print(f"  ! {name} 没有 mihomo 上游映射")
        return False
    try:
        body = fetch(BASE.format(n=up))
    except Exception as exc:
        print(f"  ! {name} 下载失败: {exc}")
        return False
    text = body.decode("utf-8", "replace")
    if "payload:" not in text:
        print(f"  ! {name} 内容不是 Clash 规则（缺 payload）")
        return False
    count = text.count("- DOMAIN") + text.count("- IP-CIDR") + text.count("- PROCESS")
    limit = MIN_RULES.get(name, 10)
    if count < limit:
        print(f"  ! {name} 只有 {count} 条，低于下限 {limit}，不覆盖")
        return False

    extra = [d for d in EXTRA.get(name, []) if f"  - {d}" not in text]
    if extra:
        text = text.rstrip("\n") + "\n" + "".join(f"  - {d}\n" for d in extra)
        count += len(extra)

    head = (f"# NAME: {name}（mihomo / Nikki）\n"
            f"# SOURCE: blackmatrix7/ios_rule_script  rule/Clash/{up}/{up}.yaml\n"
            f"# TOTAL: {count}\n"
            f"# NOTE: 由 tools/build_mihomo_rules.py 生成，勿手改\n")
    out = os.path.join(OUT, f"{name}.yaml")
    old = open(out, encoding="utf-8").read() if os.path.exists(out) else ""
    new = head + text
    if new == old:
        print(f"  无变化 {name:12s} {count} 条")
        return False
    if check_only:
        print(f"  有变化 {name:12s} {count} 条")
        return True
    os.makedirs(OUT, exist_ok=True)
    open(out, "w", encoding="utf-8").write(new)
    print(f"  更新 {name:12s} {count} 条")
    return True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("only", nargs="?", help="只构建某个清单，如 AIGC")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    names = [a.only] if a.only else list(MAP)
    if a.only and a.only not in MAP:
        print(f"未知清单 {a.only}，可选：{', '.join(MAP)}", file=sys.stderr)
        return 2
    changed = sum(1 for n in names if build(n, a.check))
    print(f"\n变更 {changed} 个文件" + ("（--check）" if a.check else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
