#!/usr/bin/env python3
"""汇总各模块「上游更新.md」里记录的待合并项。

用法：
  python3 tools/report_upstream_updates.py              # 打印 markdown 摘要
  python3 tools/report_upstream_updates.py --title      # 只打印标题行里的模块名
  python3 tools/report_upstream_updates.py --github-out  # 写入 $GITHUB_OUTPUT（changed=true/false）

退出码：0 无待办；1 有待办。CI 据此决定是否开 Issue / 发邮件。
"""

import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARK = re.compile(r"^##\s*有更新\s*$", re.M)


def collect():
    """返回 [(模块目录名, [变化地址, ...]), ...]"""
    found = []
    base = os.path.join(ROOT, "Surge")
    if not os.path.isdir(base):
        return found
    for d in sorted(os.listdir(base)):
        marker = os.path.join(base, d, "上游", "上游更新.md")
        if not os.path.exists(marker):
            continue
        text = open(marker, encoding="utf-8").read()
        m = MARK.search(text)
        if not m:
            continue
        urls = []
        for line in text[m.end():].splitlines():
            line = line.strip()
            if line.startswith("- "):
                urls.append(line[2:].strip())
            elif line.startswith("#"):
                break
        if urls:
            found.append((d, urls))
    return found


def main():
    found = collect()
    gh_out = os.environ.get("GITHUB_OUTPUT")
    if "--title" in sys.argv:
        print("、".join(d for d, _ in found))
        return 0 if not found else 1

    if "--github-out" in sys.argv and gh_out:
        with open(gh_out, "a", encoding="utf-8") as f:
            f.write(f"changed={'true' if found else 'false'}\n")
            f.write(f"summary={'、'.join(d for d, _ in found)}\n")
        return 0

    if not found:
        print("所有模块的上游都没有变化。")
        return 0

    print("## 上游有变化的模块\n")
    for d, urls in found:
        print(f"### {d}\n")
        for u in urls:
            print(f"- {u}")
        print()
    print("\n> 这些模块已与上游分叉，只提示不自动合并；确认后再改。")
    return 1


if __name__ == "__main__":
    sys.exit(main())
