#!/usr/bin/env python3
"""仓库自检：先跑这个，再提交。

检查项：
1. 每个客户端目录的 README「当前模块」清单与真实子目录一一对应（用 `- `目录名`` 格式）
2. 每个模块目录都有 README.md
3. 每个模块目录都有该客户端的模块文件
4. .sgmodule 顶部有 #!name / #!desc
5. 模块里引用的本仓 raw 地址都真实存在（忽略 ?v= 查询串）
6. MITM hostname 行使用 %APPEND% / %INSERT%

用法：
    python3 tools/check_repo.py            # 全仓，外链按 warning 统计
    python3 tools/check_repo.py Surge      # 只查一个客户端
    python3 tools/check_repo.py --strict   # 外链也算 error（本地化完成后启用）
退出码 0 = 通过（可有 warning），1 = 有 error。
"""
import hashlib
import os
import re
import subprocess
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# 客户端目录 -> 允许的模块文件后缀
CLIENTS = {
    "Surge": (".sgmodule",),
    "Loon": (".plugin",),
    "QuantumultX": (".qx.conf",),
    "Egern": (".yaml", ".module"),
    "Stash": (".stoverride",),
    "Shadowrocket": (".conf", ".yaml"),
    "Clash": (".yaml", ".conf"),
    "Sub-Store": (".js",),
}

LIST_ITEM = re.compile(r"^- `([^`]+)`\s*$")
RAW_REF = re.compile(
    r"https://raw\.githubusercontent\.com/([^/\s]+)/NetWork-Module/([^/\s]+)/([^\s,\"')\]]+)"
)

# 客户端目录下的资源目录：不按模块规范检查，但必须有 README
RESOURCE_NAMES = {"Rules", "Profiles", "GeoIP"}

# 动态转换 / 代理服务：靠参数实时转换，没有固定文件可存，允许保留
DYNAMIC_HOSTS = ("script.hub",)

# 外部可执行资源引用（脚本 / 规则 / 模块）：都应该本地化
EXT_EXEC = re.compile(
    r"https?://(?:raw\.githubusercontent\.com|gist\.githubusercontent\.com|"
    r"hub\.nan\.cn|hub\.nange\.cn|mirror\.ghproxy\.com)[^\s,\"')]+"
)
UNLOCALIZED = []

# 顶层允许的非客户端目录
KNOWN_TOP = {"tools", ".github", ".git"}

errors = []
warns = []


def err(msg):
    errors.append(msg)


def warn(msg):
    warns.append(msg)


def repo_owner():
    try:
        url = subprocess.check_output(
            ["git", "-C", ROOT, "remote", "get-url", "origin"], text=True
        ).strip()
    except Exception:
        return None
    m = re.search(r"github\.com[:/]([^/]+)/", url)
    return m.group(1) if m else None


OWNER = repo_owner()


def read(path):
    with open(path, encoding="utf-8", errors="replace") as fh:
        return fh.read()


def all_files():
    out = set()
    for dp, dns, fns in os.walk(ROOT):
        dns[:] = [d for d in dns if d not in {".git"}]
        for fn in fns:
            out.add(os.path.relpath(os.path.join(dp, fn), ROOT))
    return out


FILES = all_files()


def check_client(client, suffix):
    cdir = os.path.join(ROOT, client)
    if not os.path.isdir(cdir):
        warn(f"{client}: 目录不存在，跳过")
        return
    readme = os.path.join(cdir, "README.md")
    if not os.path.exists(readme):
        err(f"{client}: 缺少二级目录 README.md")
        return

    listed = [m.group(1) for m in map(LIST_ITEM.match, read(readme).splitlines()) if m]
    dirs = sorted(
        d for d in os.listdir(cdir)
        if os.path.isdir(os.path.join(cdir, d)) and not d.startswith(".")
    )

    for d in dirs:
        if d not in listed and d not in RESOURCE_NAMES:
            err(f"{client}/README.md: 清单缺 `{d}`（目录存在但二级 README 没写）")
    for item in listed:
        if item not in dirs:
            err(f"{client}/README.md: 清单里的 `{item}` 在目录中不存在（改名/删除后没更新）")
    run = []
    for line in read(readme).splitlines():
        m = LIST_ITEM.match(line)
        if m:
            run.append(m.group(1))
            continue
        if run:
            if run != sorted(run, key=str.casefold):
                warn(f"{client}/README.md: 清单顺序和目录排序不一致（建议按名称排序）")
            run = []
    if run and run != sorted(run, key=str.casefold):
        warn(f"{client}/README.md: 清单顺序和目录排序不一致（建议按名称排序）")

    bases = {}
    for d in dirs:
        if d in RESOURCE_NAMES:
            continue
        base = re.sub(r"-(旧版|精简版|抓Cookie版|内存优化|增强|52pojie)$", "", d)
        bases.setdefault(base, []).append(d)
    for base, group in bases.items():
        if len(group) > 1:
            warn(f"{client}: 疑似同功能多份 {group}（§1.3 一种功能只建一个目录）")

    for d in dirs:
        if client == "Surge" and d not in RESOURCE_NAMES and re.search(r"(Sign|Checkin|CheckIn)", d):
            warn(f"{client}/{d}: 目录名还带英文后缀 Sign/Checkin（§1.3 用中文功能词）")
        if client == "Surge" and d not in RESOURCE_NAMES and not re.search(r"[\u4e00-\u9fa5]", d):
            warn(f"{client}/{d}: 目录名缺少中文功能词（AGENTS §1.3：品牌 + 功能）")
        if d in RESOURCE_NAMES:
            if not os.path.exists(os.path.join(cdir, d, "README.md")):
                err(f"{client}/{d}: 资源目录缺少 README.md")
            continue
        mdir = os.path.join(cdir, d)
        files = []
        for dp, _dns, fns in os.walk(mdir):
            for fn in fns:
                files.append(os.path.relpath(os.path.join(dp, fn), mdir))
        if "README.md" not in files:
            err(f"{client}/{d}: 缺少模块 README.md")
        else:
            rt = read(os.path.join(mdir, "README.md"))
            mt = re.search(r"^-\s*类型：(.+)$", rt, re.M)
            if not mt:
                warn(f"{client}/{d}/README.md: 缺「- 类型：自研 / 二改 / 上游本地化」标注（§1.7）")
            else:
                typ = mt.group(1).strip()
                up = os.path.isdir(os.path.join(mdir, "上游"))
                if typ.startswith("自研") and up:
                    err(f"{client}/{d}: 标注自研，却有 上游/ 目录（§1.7）")
                if typ.startswith("上游") and not up and "待补" not in typ:
                    warn(f"{client}/{d}: 标注上游来源，但缺 上游/ 目录（§1.7）")
        # 上游快照检查（快照文件不参与外链/头部检查）
        up_dir = os.path.join(mdir, "上游")
        top_files = [f for f in files if not f.startswith("上游/")]
        texts = []
        for f in top_files:
            if f.endswith((".sgmodule", ".plugin", ".yaml", ".stoverride", ".conf")):
                try:
                    texts.append(read(os.path.join(mdir, f)))
                except Exception:
                    pass
        if os.path.isdir(up_dir):
            if not os.path.exists(os.path.join(up_dir, "SOURCE.md")):
                err(f"{client}/{d}/上游: 缺少 SOURCE.md")
            else:
                src = os.path.join(up_dir, "SOURCE.md")
                stext = read(src)
                for url, name, sha in re.findall(
                        r"\| (https?://[^ ]+) \| `([^`]+)` \| `([0-9a-f]{64})`", stext):
                    loc = os.path.join(mdir, name)
                    if not os.path.exists(loc):
                        err(f"{client}/{d}: SOURCE 记的本地文件不存在 -> {name}")
                    elif hashlib.sha256(open(loc, "rb").read()).hexdigest() != sha:
                        err(f"{client}/{d}/{name}: sha256 与 SOURCE 不一致（本仓版被改过？）")
                    snap = os.path.join(up_dir, "原版-" + name)
                    if not os.path.exists(snap):
                        err(f"{client}/{d}/上游: 缺脚本快照 原版-{name}")
                    elif hashlib.sha256(open(snap, "rb").read()).hexdigest() != sha:
                        err(f"{client}/{d}/上游/原版-{name}: 快照被改过，sha256 不一致")
                for snap, url, sha in re.findall(
                        r"\| `([^`]+)` \| (https?://[^ ]+) \| `([0-9a-f]{64})`", stext):
                    p2 = os.path.join(up_dir, snap)
                    if not os.path.exists(p2):
                        err(f"{client}/{d}/上游: SOURCE 记的模块本体不存在 -> {snap}")
                    elif hashlib.sha256(open(p2, "rb").read()).hexdigest() != sha:
                        err(f"{client}/{d}/上游/{snap}: 模块本体 sha256 与 SOURCE 不一致")
                ups = os.listdir(up_dir)
                if not any(x.startswith("原版-") for x in ups):
                    err(f"{client}/{d}/上游: 只有 SOURCE.md，没有上游原版文件")
                MOD_EXT = (".sgmodule", ".plugin", ".yaml", ".stoverride", ".conf", ".snippet")
                if not any(x.startswith("原版-") and x.endswith(MOD_EXT) for x in ups):
                    warn(f"{client}/{d}/上游: 缺模块本体快照（原版-* 模块文件）")
            readme_p = os.path.join(mdir, "README.md")
            if os.path.exists(readme_p) and "上游/" not in read(readme_p):
                warn(f"{client}/{d}/README.md: 没写明上游原版保存在 上游/ 目录")
            for rp, _rds, rfs in os.walk(up_dir):
                for rf in rfs:
                    if rf == "SOURCE.md":
                        continue
                    if not rf.startswith("原版-"):
                        warn(f"{client}/{d}/上游/{rf}: 快照文件未用 原版- 前缀")
        ext = set()
        for t in texts:
            body = "\n".join(
                ln for ln in t.splitlines()
                if not ln.lstrip().startswith(("#", ";", "//"))
            )
            for u in EXT_EXEC.findall(body):
                if "NetWork-Module" in u:
                    continue
                if any(h in u for h in DYNAMIC_HOSTS):
                    continue
                if re.search(r"\.(png|jpg|jpeg|gif|webp|svg)(\?|$)", u, re.I):
                    continue
                ext.add(u)
        if ext:
            UNLOCALIZED.append((f"{client}/{d}", len(ext)))

        mods = [f for f in top_files if f.endswith(suffix)]
        if not mods:
            err(f"{client}/{d}: 缺少模块文件（{' / '.join(suffix)}）")

        for f in mods:
            path = os.path.join(mdir, f)
            rel = os.path.relpath(path, ROOT)
            text = read(path)
            if f.endswith(".sgmodule"):
                if re.search(r"^name:\s", text, re.M) and not re.search(r"^#!name\s*=", text, re.M):
                    warn(f"{rel}: 内容像 Egern/YAML 模块，确认放对客户端目录")
                    continue
                if not re.search(r"^#!name\s*=", text, re.M):
                    err(f"{rel}: 缺少 #!name=")
                if not re.search(r"^#!desc\s*=", text, re.M):
                    err(f"{rel}: 缺少 #!desc=")
            for m in re.finditer(r"^hostname\s*=\s*(.+)$", text, re.M):
                line = m.group(1)
                if "%APPEND%" not in line and "%INSERT%" not in line:
                    err(f"{rel}: hostname 未用 %APPEND%/%INSERT%，会覆盖主配置 MITM 列表")


def check_raw_refs():
    for rel in sorted(FILES):
        if not rel.endswith((".sgmodule", ".plugin", ".yaml", ".stoverride", ".conf", ".js")):
            continue
        if "/上游/" in rel.replace(os.sep, "/"):
            continue
        text = read(os.path.join(ROOT, rel))
        for owner, branch, path in RAW_REF.findall(text):
            clean = urllib.parse.unquote(path.split("?")[0].split("#")[0])
            target = os.path.join(ROOT, clean)
            if not os.path.exists(target):
                err(f"{rel}: 引用的 raw 路径不存在 -> {clean}")
            if OWNER and owner != OWNER:
                warn(f"{rel}: 引用了别的仓库 {owner}（按 §3 应本地化）")


def check_top_dirs():
    for entry in sorted(os.listdir(ROOT)):
        path = os.path.join(ROOT, entry)
        if not os.path.isdir(path) or entry.startswith("."):
            continue
        if entry in CLIENTS or entry in KNOWN_TOP:
            continue
        warn(f"{entry}/: 未登记的顶层目录（新客户端按 AGENTS §1.2 登记，并在根 README 表格加一行）")


STRICT = "--strict" in sys.argv


def main():
    only = next((a for a in sys.argv[1:] if not a.startswith("-")), None)
    if not only:
        check_top_dirs()
    for client, suffix in CLIENTS.items():
        if only and client != only:
            continue
        check_client(client, suffix)
    check_raw_refs()

    if UNLOCALIZED:
        UNLOCALIZED.sort(key=lambda x: -x[1])
        head = ", ".join(f"{d}({n})" for d, n in UNLOCALIZED[:8])
        msg = (f"{len(UNLOCALIZED)} 个模块仍有外部订阅链接未本地化，"
               f"合计 {sum(n for _, n in UNLOCALIZED)} 个：{head} ...")
        (errors if STRICT else warns).append(msg)
    for w in warns:
        print(f"WARN  {w}")
    for e in errors:
        print(f"ERROR {e}")
    print(f"\n合计：{len(errors)} error / {len(warns)} warning")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
