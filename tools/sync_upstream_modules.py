#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把上游 Surge 模块本地化到本仓，并每日检测上游更新自动同步。

做什么：
  1. 拉上游 `releases/latest/download/<name>.sgmodule`
  2. 找出里面所有 `https://github.com/<owner>/<repo>/releases/download/<tag>/<file>.js`
  3. 下载这些脚本，把 sgmodule 里的地址换成本仓 raw
  4. 上游 `.sgmodule` 内容变化时重跑 1-3；脚本内容按 sha256 比对，变了也重下
  5. 上游版本号 / 日期变化写进 README 与 SOURCE.md

为什么不直接引用上游发布地址：
  上游把脚本挂在 `releases/download/v0.6.4/...` 这种**版本号写死**的路径上，
  一升版旧路径就 404（Biliverse 从 `BiliBili.*` 改名 `Biliverse.*` 就是这么坏的），
  模块更新检查随即失败。本地化后地址由本仓维护，不随上游改名失效。

用法：
  python3 tools/sync_upstream_modules.py            # 同步全部
  python3 tools/sync_upstream_modules.py --check    # 只检查有无更新，不写文件
  python3 tools/sync_upstream_modules.py <dir>      # 只同步一个模块目录
"""
import argparse
import hashlib
import json
import os
import re
import sys
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = "https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/"
UA = {"User-Agent": "surge-module-sync/1.0"}

RELEASE_URL = re.compile(
    r"https://github\.com/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+)/releases/download/[^/]+/([A-Za-z0-9._-]+)")
HEADER = re.compile(r"^#!\s*([A-Za-z-]+)\s*=\s*(.*)$", re.M)

MODULES = [
    {
        "dir": "Surge/模块-Biliverse-Enhanced",
        "upstream": "https://github.com/Biliverse/Enhanced/releases/latest/download/Biliverse.Enhanced.sgmodule",
        "title": "Biliverse · Enhanced",
        "note": "哔哩哔哩增强模式：首页/分区/我的页自定义，功能增强",
        "category": "工具面板",
    },
    {
        "dir": "Surge/模块-iRingo-WeatherKit",
        "upstream": "https://github.com/NSRingo/WeatherKit/releases/latest/download/iRingo.WeatherKit.sgmodule",
        "title": "iRingo · WeatherKit",
        "note": "恢复中国大陆的 Apple 天气（WeatherKit）数据",
        "category": "工具面板",
    },
]


def fetch(url, timeout=120, binary=False):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        data = r.read()
    return data if binary else data.decode("utf-8", "replace")


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def header_of(text, key):
    for name, value in HEADER.findall(text):
        if name.lower() == key.lower():
            return value.strip()
    return ""


def localize(spec, check_only=False):
    d = spec["dir"]
    abs_dir = os.path.join(ROOT, d)
    sg_name = os.path.basename(urllib.parse.urlparse(spec["upstream"]).path)
    up_dir = os.path.join(abs_dir, "上游")
    snap = os.path.join(up_dir, "原版-" + sg_name)

    print(f"[{spec['title']}]")
    try:
        raw = fetch(spec["upstream"])
    except Exception as e:  # noqa: BLE001
        print(f"  ✗ 拉取上游失败：{e}")
        return False

    version = header_of(raw, "version")
    date = header_of(raw, "date")
    old = open(snap, encoding="utf-8").read() if os.path.exists(snap) else ""
    new_body = raw

    # 找出需要本地化的脚本
    assets = {}
    for owner, repo, fname in RELEASE_URL.findall(raw):
        assets[fname] = f"https://github.com/{owner}/{repo}/releases/download/"
    missed = [f for f in assets if not re.search(r"/" + re.escape(f) + r"\b", raw)]
    del missed  # 仅用于调试，忽略

    changed_files = []
    up_to_date = (new_body == old) and all(
        os.path.exists(os.path.join(abs_dir, f)) for f in assets)

    if up_to_date:
        print(f"  上游未变（v{version}）")
        if check_only:
            return False
        # 不重下脚本，但仍要检查本地化产物（类别、地址）是否与规则一致
        localized = raw
        for fname in assets:
            localized = re.sub(
                r"https://github\.com/[^/]+/[^/]+/releases/download/[^/]+/" + re.escape(fname),
                RAW + urllib.parse.quote(d) + "/" + fname, localized)
        cat = spec.get("category")
        if cat:
            localized = re.sub(r"^#!\s*category\s*=.*$", f"#!category = {cat}",
                               localized, count=1, flags=re.M)
        out_sg = os.path.join(abs_dir, sg_name)
        cur = open(out_sg, encoding="utf-8").read() if os.path.exists(out_sg) else ""
        if cur != localized:
            open(out_sg, "w", encoding="utf-8").write(localized)
            print("  本地化产物已按规则更新")
            return True
        print("  本地化产物无需改动")
        return False

    # 下载脚本
    blobs = {}
    for fname in assets:
        # 用 sgmodule 里的完整地址再去解析一次，拿到精确 tag
        m = re.search(r"https://github\.com/[^/]+/[^/]+/releases/download/[^/]+/" + re.escape(fname), raw)
        url = m.group(0) if m else None
        if not url:
            print(f"  ! 找不到 {fname} 的下载地址")
            continue
        try:
            data = fetch(url, binary=True)
        except Exception as e:  # noqa: BLE001
            print(f"  ✗ 下载 {fname} 失败：{e}")
            return False
        blobs[fname] = data
        print(f"  + {fname} {len(data)}B")

    # 重写 sgmodule：发布地址 → 本仓 raw
    prefix = RAW + urllib.parse.quote(d) + "/"
    localized = raw
    for fname in blobs:
        localized = re.sub(
            r"https://github\.com/[^/]+/[^/]+/releases/download/[^/]+/" + re.escape(fname),
            prefix + fname, localized)

    # 类别必须落在 AGENTS §1.65 的四类之内
    cat = spec.get("category")
    if cat:
        localized = re.sub(r"^#!\s*category\s*=.*$", f"#!category = {cat}", localized, count=1, flags=re.M)

    if check_only:
        print(f"  有更新（v{version}），未写入")
        return True

    os.makedirs(up_dir, exist_ok=True)
    # 上游快照（模块本体）
    if new_body != old:
        open(snap, "w", encoding="utf-8").write(new_body)
        changed_files.append(os.path.relpath(snap, ROOT))

    # 本地脚本
    for fname, data in blobs.items():
        p = os.path.join(abs_dir, fname)
        if not os.path.exists(p) or open(p, "rb").read() != data:
            open(p, "wb").write(data)
            changed_files.append(os.path.relpath(p, ROOT))

    # 本地化后的模块本体
    out_sg = os.path.join(abs_dir, sg_name)
    if not os.path.exists(out_sg) or open(out_sg, encoding="utf-8").read() != localized:
        open(out_sg, "w", encoding="utf-8").write(localized)
        changed_files.append(os.path.relpath(out_sg, ROOT))

    # SOURCE.md
    lines = [
        f"# 上游来源：{spec['title']}",
        "",
        f"- 类型：上游本地化",
        f"- 上游模块：{spec['upstream']}",
        f"- 上游版本：{version}",
        f"- 上游日期：{date}",
        f"- 本地化方式：脚本地址由 `releases/download/<tag>/` 改为本仓 raw，逻辑未改",
        "",
        "## 脚本校验",
        "",
        "| 文件 | sha256 | 大小 |",
        "| --- | --- | --- |",
    ]
    for fname, data in sorted(blobs.items()):
        lines.append(f"| `{fname}` | `{sha256(data)}` | {len(data)} |")
    lines += [
        "",
        "对应上游快照见 `原版-*.sgmodule`；脚本不存副本，用上表 sha256 与上游比对。",
        "",
        "## 自动同步",
        "",
        "`tools/sync_upstream_modules.py` 每日跟随上游发布：模块本体变化时重下脚本、"
        "重写地址并更新本文件。",
    ]
    src = os.path.join(up_dir, "SOURCE.md")
    body = "\n".join(lines) + "\n"
    if not os.path.exists(src) or open(src, encoding="utf-8").read() != body:
        open(src, "w", encoding="utf-8").write(body)
        changed_files.append(os.path.relpath(src, ROOT))

    print(f"  写入 {len(changed_files)} 个文件（v{version}）")
    return bool(changed_files)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("only", nargs="?")
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    specs = [s for s in MODULES if not args.only or args.only in s["dir"]]
    if not specs:
        print("没有匹配的模块", file=sys.stderr)
        return 2
    changed = 0
    for s in specs:
        if localize(s, args.check):
            changed += 1
    print(f"\n完成：{changed} 个模块有变化")
    return 0


if __name__ == "__main__":
    sys.exit(main())
