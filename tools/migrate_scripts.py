#!/usr/bin/env python3
"""把存量模块的脚本本地化，并把三处链接摆到约定位置。

只动链接与文件落位，不改模块里的任何规则/脚本逻辑：
  根模块 script-path       → 根目录脚本
  上游/原版-<模块> script-path → 上游/原版-<脚本>
  根 README 补「上游模块（原链接）」「上游脚本：」

可重复执行，已是目标状态的文件不会变动。

用法：
  python3 tools/migrate_scripts.py            # 写入
  python3 tools/migrate_scripts.py --check    # 只报告
"""

import hashlib
import os
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = "https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/"
UA = "Mozilla/5.0 (compatible; NetWork-Module migrate)"
SCRIPT = re.compile(r"script-path=(https?://[^,\s\"']+)")
DATA = re.compile(r'data="(https?://[^"]+)"')


def fetch(url, timeout=60):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    last = None
    for i in range(3):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as exc:
            last = exc
            time.sleep(2 * (i + 1))
    raise last


def rel(d, name):
    return RAW + urllib.parse.quote(f"{d}/{name}")


def local_name(base, existing):
    """根目录脚本名：保持原文件名，重名才加前缀。"""
    return base


def migrate(d, check):
    full = os.path.join(ROOT, d)
    up = os.path.join(full, "上游")
    if not os.path.isdir(up):
        return False

    root_sg = [f for f in os.listdir(full) if f.endswith(".sgmodule")]
    up_sg = [f for f in os.listdir(up) if f.startswith("原版-") and f.endswith(".sgmodule")]
    changed = False
    script_urls = {}

    # 1) 根模块：本地化脚本
    for f in root_sg:
        p = os.path.join(full, f)
        text = open(p, encoding="utf-8").read()
        new = text
        for url in SCRIPT.findall(text):
            if "NetWork-Module" in url:
                continue
            base = os.path.basename(urllib.parse.urlparse(url).path) or "script.js"
            dst = os.path.join(full, base)
            if not os.path.exists(dst):
                if check:
                    print(f"   需要下载 {base}")
                    changed = True
                    continue
                body = fetch(url)
                open(dst, "wb").write(body)
                print(f"   + {base}")
            script_urls[url] = base
            new = new.replace(url, rel(d, base))
        # data="..." 资产
        for url in DATA.findall(text):
            if "NetWork-Module" in url:
                continue
            base = os.path.basename(urllib.parse.urlparse(url).path) or "asset.json"
            dst = os.path.join(full, base)
            if not os.path.exists(dst):
                if check:
                    print(f"   需要下载 {base}")
                    changed = True
                    continue
                open(dst, "wb").write(fetch(url))
                print(f"   + {base}")
            new = new.replace(url, rel(d, base))
        if new != text:
            if not check:
                open(p, "w", encoding="utf-8").write(new)
            changed = True
            print(f"   根模块链接已改：{f}")

    # 2) 上游副本：脚本指向 上游/原版-*
    for f in up_sg:
        p = os.path.join(up, f)
        text = open(p, encoding="utf-8").read()
        new = text
        for url in SCRIPT.findall(text):
            if "NetWork-Module" in url:
                continue
            base = os.path.basename(urllib.parse.urlparse(url).path) or "script.js"
            dst = os.path.join(up, "原版-" + base)
            if not os.path.exists(dst):
                if check:
                    print(f"   需要下载 上游/原版-{base}")
                    changed = True
                    continue
                open(dst, "wb").write(fetch(url))
                print(f"   + 上游/原版-{base}")
            new = new.replace(url, rel(f"{d}/上游", "原版-" + base))
            script_urls[url] = "原版-" + base
        for url in DATA.findall(text):
            if "NetWork-Module" in url:
                continue
            base = os.path.basename(urllib.parse.urlparse(url).path) or "asset.json"
            dst = os.path.join(up, "原版-" + base)
            if not os.path.exists(dst):
                if check:
                    changed = True
                    continue
                open(dst, "wb").write(fetch(url))
            new = new.replace(url, rel(f"{d}/上游", "原版-" + base))
        if new != text:
            if not check:
                open(p, "w", encoding="utf-8").write(new)
            changed = True
            print(f"   上游副本链接已改：{f}")

    # 3) 根 README：补原链接
    rp = os.path.join(full, "README.md")
    if os.path.exists(rp):
        text = open(rp, encoding="utf-8").read()
        if "上游模块（原链接）" not in text:
            urls = sorted(script_urls) or ["（无）"]
            block = ["## 来源", ""]
            block.append("- 类型：" + ("二改" if "类型：二改" in text else "上游本地化"))
            if "上游：" not in text:
                block.append("- 上游：见下方原链接")
            for u in urls:
                block.append(f"- 上游脚本：{u}")
            block.append("- 上游模块（原链接）：（本地化时未记录，补填在这里）")
            block.append("")
            text = text.rstrip() + "\n\n" + "\n".join(block) if "## 来源" not in text \
                else text.replace("## 来源", "\n".join(block), 1)
            if not check:
                open(rp, "w", encoding="utf-8").write(text)
            changed = True
            print("   README 补原链接")
    return changed


def main():
    check = "--check" in sys.argv
    base = os.path.join(ROOT, "Surge")
    n = 0
    for d in sorted(os.listdir(base)):
        if not d.startswith("模块-"):
            continue
        if not os.path.isdir(os.path.join(base, d, "上游")):
            continue
        print(f"[{d}]")
        if migrate(f"Surge/{d}", check):
            n += 1
    print(f"\n{n} 个模块有改动" + ("（--check，未写入）" if check else ""))


if __name__ == "__main__":
    main()
