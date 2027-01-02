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
    python3 tools/check_repo.py --skip-refs  # 跳过本仓 raw 地址存活检查（提交前用）
    python3 tools/check_repo.py --skip-refs --rules-only  # 只查规则清单文档/产物（规则生成流水线用）
退出码 0 = 通过（可有 warning），1 = 有 error。
"""
import hashlib
import os
import re
import subprocess
import sys
import urllib.parse
import urllib.request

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
            if not os.path.exists(os.path.join(up_dir, "README.md")):
                # 上游说明可以写在模块根 README；这里不强制
                pass
            else:
                src = os.path.join(up_dir, "README.md")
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
                watch_only = "上游更新.md" in ups   # 只探测型：不存原件，靠 sha256 比对
                if not watch_only and not any(x.startswith("原版-") for x in ups):
                    err(f"{client}/{d}/上游: 只有 README.md，没有上游原版文件")
                # 上游可能是纯脚本仓库，不强求有模块本体；只要有 原版-* 快照即可
                if not watch_only and not any(x.startswith("原版-") for x in ups):
                    warn(f"{client}/{d}/上游: 缺上游原版快照（原版-* 文件）")
            readme_p = os.path.join(mdir, "README.md")
            if (os.path.exists(readme_p) and not os.path.exists(os.path.join(up_dir, "上游更新.md"))
                    and "上游/" not in read(readme_p)):
                warn(f"{client}/{d}/README.md: 没写明上游原版保存在 上游/ 目录")
            for rp, _rds, rfs in os.walk(up_dir):
                for rf in rfs:
                    if rf in ("README.md", "上游更新.md"):
                        continue   # 说明/探测记录，不是上游原件
                    if not rf.startswith("原版-"):
                        errors.append(f"{client}/{d}/上游/{rf}: 只允许 README.md / 上游更新.md / 原版-*")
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


# ---------------- 规则清单检查 ----------------

RULES_DIR = os.path.join(ROOT, "Surge", "Rules")
BACKTICK_FILE = re.compile(r"`([A-Za-z0-9_.\-]+\.(?:list|dset))`")
RAW_LOCAL = re.compile(
    r"https://raw\.githubusercontent\.com/lylywayr/NetWork-Module/[^\s,\"']+")


def _rule_files(d):
    if not os.path.isdir(d):
        return set()
    return {f for f in os.listdir(d) if f.endswith((".list", ".dset"))}


def check_rules_docs():
    """README 里列出的清单必须与目录实际文件一一对应。"""
    for d in (RULES_DIR, os.path.join(RULES_DIR, "iOS")):
        if not os.path.isdir(d):
            continue
        readme = os.path.join(d, "README.md")
        if not os.path.exists(readme):
            errors.append(f"{os.path.relpath(d, ROOT)}/: 缺少 README.md")
            continue
        text = open(readme, encoding="utf-8", errors="replace").read()
        # 维护记录里会提到已删文件名（历史沿革），不参与一致性比对
        for marker in ("## 维护记录", "## 更新记录"):
            idx = text.find(marker)
            if idx > 0:
                text = text[:idx]
        # 只看表格行与列表项：正文里提到某个文件名是在解释历史，不是「列出清单」
        documented = set()
        for line in text.splitlines():
            lst = line.lstrip()
            if lst.startswith(("|", "-", "*")):
                documented |= set(BACKTICK_FILE.findall(line))
        actual = _rule_files(d)
        rel = os.path.relpath(d, ROOT)
        for f in sorted(actual - documented):
            errors.append(f"{rel}/{f}: 文件存在但 README 未列出")
        for f in sorted(documented - actual):
            errors.append(f"{rel}/{f}: README 列出了但文件不存在")


def check_rule_refs():
    """Profile 与模块里引用的本仓 raw 地址必须可访问。"""
    refs = {}
    for base in ("Surge/Profiles", "Surge"):
        for dirpath, _, files in os.walk(os.path.join(ROOT, base)):
            for fn in files:
                if not fn.endswith((".conf", ".sgmodule")):
                    continue
                fp = os.path.join(dirpath, fn)
                try:
                    text = open(fp, encoding="utf-8", errors="replace").read()
                except OSError:
                    continue
                for url in RAW_LOCAL.findall(text):
                    refs.setdefault(url.rstrip(","), os.path.relpath(fp, ROOT))
    for url, src in sorted(refs.items()):
        try:
            req = urllib.request.Request(url, method="HEAD",
                                         headers={"User-Agent": "check-repo/1.0"})
            with urllib.request.urlopen(req, timeout=15) as r:
                if r.status >= 400:
                    errors.append(f"{src}: 引用返回 {r.status} -> {url}")
        except Exception as e:  # noqa: BLE001
            code = getattr(e, "code", None)
            if code == 404:
                errors.append(f"{src}: 引用 404（文件不存在）-> {url}")
            else:
                warn(f"{src}: 引用检查失败（{code or type(e).__name__}）-> {url}")
    print(f"  refs: 检查 {len(refs)} 个本仓 raw 地址")


def _read_rules(path):
    out = []
    for line in open(path, encoding="utf-8", errors="replace"):
        s = line.strip()
        if s and not s.startswith(("#", "//")):
            out.append(s)
    return out


def check_rule_artifacts():
    """生成产物格式与一致性。"""
    ios = os.path.join(RULES_DIR, "iOS")

    # ASN-CN.list：每行 IP-ASN,<数字>，无重复，数量够
    asn = os.path.join(ios, "ASN-CN.list")
    if os.path.exists(asn):
        rows = _read_rules(asn)
        bad = [r for r in rows if not re.fullmatch(r"IP-ASN,\d+", r)]
        if bad:
            errors.append(f"ASN-CN.list: {len(bad)} 行格式非法，例 {bad[0]}")
        if len(rows) != len(set(rows)):
            errors.append(f"ASN-CN.list: 存在重复行（{len(rows)} 行 / {len(set(rows))} 唯一）")
        if len(rows) < 3000:
            errors.append(f"ASN-CN.list: 仅 {len(rows)} 条，低于下限 3000")
    else:
        errors.append("ASN-CN.list: 缺失")

    # GameCN.dset：.suffix 或裸域
    dset = os.path.join(ios, "GameCN.dset")
    if os.path.exists(dset):
        rows = _read_rules(dset)
        bad = [r for r in rows if not re.fullmatch(r"\.?[A-Za-z0-9_.\-]+", r)]
        if bad:
            errors.append(f"GameCN.dset: {len(bad)} 行格式非法，例 {bad[0]}")

    # 游戏三件套条数守恒
    game = os.path.join(ios, "Game.list")
    cn = os.path.join(ios, "GameCN.list")
    intl = os.path.join(ios, "GameIntl.list")
    if all(os.path.exists(x) for x in (game, cn, intl)):
        a, b, c = len(_read_rules(game)), len(_read_rules(cn)), len(_read_rules(intl))
        # Intl 允许比源清单多出固定补充条目（split_game_rules.py 的 EXTRA_INTL）
        extra = b + c - a
        if extra < 0:
            errors.append(f"游戏拆分丢条目：Game {a} > CN {b} + Intl {c}")
        elif extra > 10:
            errors.append(f"游戏拆分多出 {extra} 条，检查 EXTRA_INTL 是否失控")
        if b == 0:
            errors.append("GameCN.list 为空：拆分判据可能失效")


# 模块类别白名单（AGENTS §1.65）
ALLOWED_CATEGORIES = {"广告拦截", "工具面板", "解锁增强", "签到任务"}
CATEGORY_LINE = re.compile(r"^#!\s*category\s*=\s*(.+)$", re.M)


def check_module_categories():
    """每个 .sgmodule 的 #!category 必须是四个允许值之一。"""
    for dirpath, _, files in os.walk(os.path.join(ROOT, "Surge")):
        for fn in files:
            if not fn.endswith(".sgmodule"):
                continue
            rel_parts = os.path.relpath(dirpath, ROOT).split(os.sep)
            if "上游" in rel_parts:
                continue  # 上游快照保持原始内容，sha256 依赖它与上游一致
            fp = os.path.join(dirpath, fn)
            try:
                head = open(fp, encoding="utf-8", errors="replace").read(4000)
            except OSError:
                continue
            rel = os.path.relpath(fp, ROOT)
            first = next((l for l in head.splitlines() if l.strip()), "")
            if not first.lstrip().startswith("#!name"):
                # Surge 只认第一行的 #!name，前面有注释会退化成哈希名 + 未分类
                errors.append(f"{rel}: 首行必须是 #!name（当前：{first[:40]}）")
            m = CATEGORY_LINE.search(head)
            if not m:
                errors.append(f"{rel}: 缺少 #!category")
                continue
            cat = m.group(1).strip()
            if cat not in ALLOWED_CATEGORIES:
                errors.append(
                    f"{rel}: 类别「{cat}」不在允许范围 "
                    f"({' / '.join(sorted(ALLOWED_CATEGORIES))})")


# 派生规则集：由 Game.yml 一条流水线产出，不单独建流水线
DERIVED_RULESETS = {"GameCN.list", "GameIntl.list", "GameCN.dset"}


def managed_modules():
    """读 sync_upstream_modules.py 的 MODULES，拿到「由同步器托管」的目录。"""
    fp = os.path.join(ROOT, "tools", "sync_upstream_modules.py")
    if not os.path.exists(fp):
        return []
    ns = {}
    src = open(fp, encoding="utf-8").read()
    m = re.search(r"^MODULES = \[(.*?)^\]", src, re.S | re.M)
    if not m:
        return []
    return re.findall(r'"dir"\s*:\s*"([^"]+)"', src)


def check_workflows():
    """托管模块一条流水线；模块内不得残留外链脚本。"""
    wf_dir = os.path.join(ROOT, ".github", "workflows")
    if not os.path.isdir(wf_dir):
        errors.append(".github/workflows 不存在")
        return
    have = {os.path.splitext(f)[0] for f in os.listdir(wf_dir) if f.endswith(".yml")}

    for d in managed_modules():
        name = os.path.basename(d)
        if name not in have:
            errors.append(f"托管模块 {name} 缺同名流水线 .github/workflows/{name}.yml")

    rules = os.path.join(ROOT, "Surge", "Rules", "iOS")
    if os.path.isdir(rules):
        for f in sorted(os.listdir(rules)):
            if not f.endswith((".list", ".dset")) or f in DERIVED_RULESETS:
                continue
            stem = os.path.splitext(f)[0]
            if stem not in have:
                errors.append(f"规则集 {f} 缺同名流水线 .github/workflows/{stem}.yml")


def check_module_layout():
    """三级目录只允许 上游/ 一个子目录；自研模块不得带 上游/。"""
    base = os.path.join(ROOT, "Surge")
    if not os.path.isdir(base):
        return
    for d in sorted(os.listdir(base)):
        full = os.path.join(base, d)
        if not os.path.isdir(full) or not d.startswith("模块-"):
            continue
        subs = [x for x in os.listdir(full) if os.path.isdir(os.path.join(full, x))]
        extra = [x for x in subs if x != "上游"]
        if extra:
            errors.append(f"{d}: 三级目录下不允许自建子目录 {extra}")
        readme = os.path.join(full, "README.md")
        if os.path.exists(readme) and "上游" in subs:
            text = read(readme)
            if re.search(r"类型[：:]\s*自研", text):
                errors.append(f"{d}: 类型为自研，但存在 上游/ 目录")


def check_link_layout():
    """根模块 → 根脚本；上游副本 → 上游脚本；原链接记在根 README。"""
    base = os.path.join(ROOT, "Surge")
    if not os.path.isdir(base):
        return
    for d in sorted(os.listdir(base)):
        full = os.path.join(base, d)
        if not os.path.isdir(full) or not d.startswith("模块-"):
            continue
        up = os.path.join(full, "上游")
        sgs = [f for f in os.listdir(full) if f.endswith(".sgmodule")]
        if not sgs:
            errors.append(f"{d}: 没有 .sgmodule")
            continue

        # 根模块：脚本不能落在 上游/
        for f in sgs:
            text = open(os.path.join(full, f), encoding="utf-8", errors="replace").read()
            for u in re.findall(r'script-path=(https?://\S+?)(?:,|$)', text):
                if "/%E4%B8%8A%E6%B8%B8/" in u or "/上游/" in urllib.parse.unquote(u):
                    errors.append(f"{d}/{f}: 根模块的 script-path 指向了 上游/")

        if not os.path.isdir(up):
            continue

        # 上游副本：脚本必须落在 上游/
        ups = [f for f in os.listdir(up) if f.startswith("原版-") and f.endswith(".sgmodule")]
        if not [f for f in os.listdir(up) if f.startswith("原版-")]:
            errors.append(f"{d}/上游: 没有任何 原版-* 原件")
        for f in ups:
            text = open(os.path.join(up, f), encoding="utf-8", errors="replace").read()
            for u in re.findall(r'script-path=(https?://\S+?)(?:,|$)', text):
                dec = urllib.parse.unquote(u)
                if "/上游/" not in dec and d not in dec:
                    errors.append(f"{d}/上游/{f}: script-path 应指向 上游/ 或本模块目录")
                    break

        # 根 README：必须记录原链接
        rp = os.path.join(full, "README.md")
        if not os.path.exists(rp):
            errors.append(f"{d}: 缺少 README.md")
            continue
        rtext = open(rp, encoding="utf-8", errors="replace").read()
        if "上游模块（原链接）" not in rtext:
            errors.append(f"{d}/README.md: 未记录「上游模块（原链接）」")
        if "上游脚本" not in rtext:
            errors.append(f"{d}/README.md: 未记录上游脚本原链接")


def check_external_scripts():
    """模块里还有指向第三方的 script-path → 警告（未本地化）。"""
    ext = re.compile(r'script-path=(https?://[^,\s"\'&]+)')
    base = os.path.join(ROOT, "Surge")
    if not os.path.isdir(base):
        return
    for d in sorted(os.listdir(base)):
        full = os.path.join(base, d)
        if not os.path.isdir(full) or not d.startswith("模块-"):
            continue
        for fn in os.listdir(full):
            if not fn.endswith(".sgmodule"):
                continue
            text = open(os.path.join(full, fn), encoding="utf-8", errors="replace").read()
            out = [u for u in set(ext.findall(text)) if "NetWork-Module" not in u]
            if out:
                errors.append(f"{d}/{fn}: 仍有 {len(out)} 个外链脚本，未本地化")
                break


STRICT = "--strict" in sys.argv
SKIP_REFS = "--skip-refs" in sys.argv
RULES_ONLY = "--rules-only" in sys.argv


def main():
    only = next((a for a in sys.argv[1:] if not a.startswith("-")), None)
    if RULES_ONLY:
        # 规则生成流水线专用：只查规则清单文档 / 产物一致性，
        # 不因模块目录等存量问题阻塞每日规则生成
        check_rules_docs()
        check_rule_artifacts()
        if not SKIP_REFS:
            check_rule_refs()
    else:
        if not only:
            check_top_dirs()
        for client, suffix in CLIENTS.items():
            if only and client != only:
                continue
            check_client(client, suffix)
        check_raw_refs()
        if not only:
            check_module_categories()
            check_workflows()
            check_external_scripts()
            check_module_layout()
            check_link_layout()
            check_rules_docs()
            check_rule_artifacts()
            if not SKIP_REFS:
                check_rule_refs()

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
