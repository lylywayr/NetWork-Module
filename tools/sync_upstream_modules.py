#!/usr/bin/env python3
"""把上游模块连同它引用的脚本一起本地化到本仓，并每日跟随上游更新。

约定（AGENTS.md §1.4 / §2.3）：
  模块根目录   <品牌><功能>.sgmodule、<功能>-<用途>.js
  上游/        README.md、原版-<原件>（字节不改）

用法：
  python3 tools/sync_upstream_modules.py            # 有变化就写入
  python3 tools/sync_upstream_modules.py --check    # 只报告，不写
  python3 tools/sync_upstream_modules.py --only id  # 只处理一条
"""

import hashlib
import io
import json
import os
import re
import sys
import time
import ssl
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = ("https://raw.githubusercontent.com/lylywayr/NetWork-Module"
       "/main/")
UA = "Mozilla/5.0 (compatible; NetWork-Module sync)"

# 每条：目录、slug（脚本命名前缀）、上游仓库、模块资产名、上游地址、说明
MODULES = [
    {
        "id": "biliverse-enhanced",
        "dir": "Surge/模块-Biliverse-Enhanced",
        "slug": "enhanced",
        "repo": "Biliverse/Enhanced",
        "asset": "Biliverse.Enhanced.sgmodule",
        "local_sg": "Biliverse.Enhanced.sgmodule",
        "category": "工具面板",
        "note": "哔哩哔哩增强模式：首页/分区/我的页自定义，功能增强",
    },
    {
        "id": "iringo-weatherkit",
        "dir": "Surge/模块-iRingo-WeatherKit",
        "slug": "weatherkit",
        "repo": "NSRingo/WeatherKit",
        "asset": "iRingo.WeatherKit.sgmodule",
        "local_sg": "iRingo.WeatherKit.sgmodule",
        "category": "工具面板",
        "note": "恢复中国大陆的 Apple 天气（WeatherKit）数据",
    },
]

UA_SCRIPT = re.compile(r'script-path=(https?://[^,\s"\'&]+)')
UA_DATA = re.compile(r'data="(https?://[^"]+)"')
VERSION = re.compile(r"^#!\s*version\s*=\s*(\S+)\s*$", re.M)
CATEGORY = re.compile(r"^#!\s*category\s*=.*$", re.M)
NAME_LINE = re.compile(r"^#!\s*name\s*=", re.M)


def hoist_name(text: str) -> str:
    """Surge 只认第一行的 #!name，注释写在前面会退化成哈希名 + 未分类。"""
    lines = text.splitlines()
    if not lines:
        return text
    first = next((l for l in lines if l.strip()), "")
    if first.lstrip().startswith("#!name"):
        return text
    idx = next((i for i, l in enumerate(lines) if l.lstrip().startswith("#!name")), None)
    if idx is None:
        return text
    name = lines.pop(idx)
    out = []
    for l in lines:
        if l.lstrip().startswith("#!"):
            out.append(l)
        else:
            out.append(l)
    # 头信息全部提前，其余保持原序
    head = [l for l in out if l.lstrip().startswith("#!")]
    rest = [l for l in out if not l.lstrip().startswith("#!")]
    if name not in head:
        head.insert(0, name)
    return "\n".join(head + rest) + "\n"

MODULES += [
    {
        "id": "yanxuan-checkin",
        "dir": "Surge/模块-网易严选签到",
        "slug": "yanxuan",
        "repo": "xzxxn777/Surge",
        "local_sg": "YanxuanCheckin.sgmodule",
        "category": "签到任务",
        "note": "网易严选每日签到（脚本重写，只探测上游脚本）",
        "watch": [
            "https://raw.githubusercontent.com/xzxxn777/Surge/main/Script/WYYX/WYYX.js",
            "https://raw.githubusercontent.com/zjk2017/ArcadiaScriptPublic/main/BackUp/网易严选.js",
        ],
    },
    {
        "id": "pingme-checkin",
        "dir": "Surge/模块-PingMe签到",
        "slug": "pingme",
        "repo": "fmz200/wool_scripts",
        "local_sg": "PingMeCheckin.sgmodule",
        "category": "签到任务",
        "note": "PingMe 自动签到（模块自建，只探测上游脚本）",
        "watch": [
            "https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/PingMe.js",
            "https://raw.githubusercontent.com/fmz200/wool_scripts/main/Scripts/PingMe/PingMeSignin.js",
        ],
    },

    {
        "id": "xingxing-checkin",
        "dir": "Surge/模块-星星充电签到",
        "slug": "xxcd",
        "repo": "ZenmoFeiShi/Qx",
        "local_sg": "星星充电签到.sgmodule",
        "category": "签到任务",
        "note": "星星充电每日签到与任务（脚本来自 TG@ZenMoFiShi，已适配 Surge，只探测上游脚本）",
        "watch": [
            "https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/XXCD.js",
        ],
    },

    {
        "id": "pdddk-checkin",
        "dir": "Surge/模块-拼多多签到",
        "slug": "pdddk",
        "repo": "ZenmoFeiShi/Qx",
        "local_sg": "拼多多签到.sgmodule",
        "category": "签到任务",
        "note": "拼多多打卡（自动获取 CK，脚本来自 TG@ZenMoFiShi，已适配 Surge，只探测上游脚本）",
        "watch": [
            "https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/pdddk.js",
            "https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/docs/qx/pdddk.snippet",
        ],
    },

    {
        "id": "midea-checkin",
        "dir": "Surge/模块-美的服务签到",
        "slug": "midea",
        "repo": "ZenmoFeiShi/Qx",
        "local_sg": "美的服务签到.sgmodule",
        "category": "签到任务",
        "note": "美的服务签到（自动获取与刷新 CK，脚本来自 TG@ZenMoFiShi，已适配 Surge，只探测上游脚本）",
        "watch": [
            "https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/midea.js",
            "https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/docs/qx/midea.snippet",
        ],
    },

    {
        "id": "migu-vip",
        "dir": "Surge/模块-咪咕视频解锁",
        "slug": "migu_vip",
        "repo": "ZenmoFeiShi/Qx",
        "local_sg": "咪咕视频解锁.sgmodule",
        "category": "解锁增强",
        "note": "咪咕视频解锁会员（脚本来自怎么肥事，已适配 Surge，只探测上游脚本）",
        "watch": [
            "https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/migu_vip.js",
            "https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/migu_vip_share.snippet",
        ],
    },

    {
        "id": "mgtv-vip",
        "dir": "Surge/模块-芒果TV解锁",
        "slug": "mgtv_vip",
        "repo": "ZenmoFeiShi/Qx",
        "local_sg": "芒果TV解锁.sgmodule",
        "category": "解锁增强",
        "note": "芒果 TV 解锁会员（脚本来自怎么肥事，已适配 Surge，只探测上游脚本）",
        "watch": [
            "https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/mgtv_vip.js",
            "https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/mgtv_vip.snippet",
        ],
    },

    {
        "id": "bodian-unlock",
        "dir": "Surge/模块-波点音乐解锁",
        "slug": "bodian",
        "repo": "thNylHx/Tools",
        "local_sg": "BodianMusic.sgmodule",
        "category": "解锁增强",
        "note": "波点音乐解锁（上游是去广告+解锁的合集，本仓已拆分，只探测）",
        "watch": [
            "https://raw.githubusercontent.com/thNylHx/Tools/main/Surge/loonlab/BodianMusic.sgmodule",
            "https://raw.githubusercontent.com/WeiGiegie/666/main/bdyy.js",
        ],
    },

    {
        "id": "heybox-checkin",
        "dir": "Surge/模块-小黑盒签到",
        "slug": "heybox",
        "repo": "zhiaon/Modules",
        "url": "https://son.zhiaon.top/m/xiaoheihe-checkin.sgmodule",
        "local_sg": "小黑盒签到.sgmodule",
        "category": "签到任务",
        "note": "小黑盒每日签到",
    },
    {
        "id": "dandan-unlock",
        "dir": "Surge/模块-蛋蛋不语解锁",
        "slug": "dandan",
        "repo": "curtinp118/Scripthub",
        "local_sg": "蛋蛋不语解锁.sgmodule",
        "category": "解锁增强",
        "note": "蛋蛋不语 VIP 解锁（本仓为 jq 重写，只探测上游脚本）",
        "watch": ["https://raw.githubusercontent.com/curtinp118/Scripthub/main/scripts/dandanvip/dandanvip_unlock.js"],
    },
    {
        "id": "huazhu-checkin",
        "dir": "Surge/模块-华住会签到",
        "slug": "huazhu",
        "repo": "evilbutcher/QuantumultX",
        "local_sg": "HuazhuCheckin.sgmodule",
        "category": "签到任务",
        "note": "华住会每日签到（脚本来自 evilbutcher，只探测上游脚本）",
        "watch": ["https://raw.githubusercontent.com/evilbutcher/QuantumultX/main/check_in/hzh/hzh.js"],
    },

    {
        "id": "bilibili-daily",
        "dir": "Surge/模块-B站每日任务",
        "slug": "bilibili",
        "repo": "ClydeTime/BiliBili",
        "url": "https://raw.githubusercontent.com/ClydeTime/BiliBili/main/modules/BiliBiliDailyBonus.sgmodule",
        "local_sg": "BiliBiliDailyBonus.sgmodule",
        "category": "签到任务",
        "note": "哔哩哔哩每日等级任务与 Cookie 抓取",
    },
    {
        "id": "biliverse-adblock",
        "dir": "Surge/模块-Biliverse-ADBlock",
        "slug": "adblock",
        "repo": "Biliverse/ADBlock",
        "asset": "BiliBili.ADBlock.sgmodule",
        "local_sg": "Biliverse.ADBlock.sgmodule",
        "category": "广告拦截",
        "note": "哔哩哔哩广告拦截（开屏、信息流、详情页）",
    },
    {
        "id": "biliverse-global",
        "dir": "Surge/模块-Biliverse-Global",
        "slug": "global",
        "repo": "Biliverse/Global",
        "asset": "BiliBili.Global.sgmodule",
        "local_sg": "Biliverse.Global.sgmodule",
        "category": "工具面板",
        "note": "哔哩哔哩区域解锁：番剧、影视、直播",
    },
    {
        "id": "biliverse-redirect",
        "dir": "Surge/模块-Biliverse-Redirect",
        "slug": "redirect",
        "repo": "Biliverse/Redirect",
        "asset": "BiliBili.Redirect.sgmodule",
        "local_sg": "Biliverse.Redirect.sgmodule",
        "category": "工具面板",
        "note": "哔哩哔哩分享链接净化与跳转修复",
    },
    {
        "id": "substore-beta",
        "dir": "Surge/模块-SubStore",
        "slug": "substore",
        "repo": "sub-store-org/Sub-Store",
        "url": "https://raw.githubusercontent.com/sub-store-org/Sub-Store/master/config/Surge-Beta.sgmodule",
        "local_sg": "SubStore.sgmodule",
        "category": "工具面板",
        "note": "Sub-Store 订阅管理（Surge 正式版参数设置）",
    },
    {
        "id": "tieba-signin",
        "dir": "Surge/模块-百度贴吧签到",
        "slug": "tieba",
        "repo": "blackmatrix7/ios_rule_script",
        "url": "https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/script/tieba/tieba_signin.sgmodule",
        "local_sg": "TiebaSignin.sgmodule",
        "category": "签到任务",
        "note": "百度贴吧每日自动签到",
    },
    {
        "id": "telegram-ip-opt",
        "dir": "Surge/模块-Telegram优选IP",
        "slug": "tgip",
        "repo": "Repcz/Tool",
        "local_sg": "Telegram优选IP.sgmodule",
        "category": "工具面板",
        "note": "Telegram 优选 IP：将 DC5 劣化 IP 重写到同 DC 优选 IP（上游 Repcz/Tool，镜像 BOBOLAOSHIV587/Rules）",
        "watch": [
            "https://raw.githubusercontent.com/BOBOLAOSHIV587/Rules/main/JS/FuckTelegram/FKTG.sgmodule",
        ],
    },
]


def fetch(url: str, timeout=90) -> bytes:
    """三次重试；仍失败则用跳过证书校验的通道（Surge MITM 会换证书）。"""
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    last = None
    for i in range(3):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as exc:            # 含证书、EOF、超时
            last = exc
            time.sleep(2 * (i + 1))
    try:
        ctx = ssl._create_unverified_context()
        with urllib.request.urlopen(req, timeout=timeout, context=ctx) as r:
            return r.read()
    except Exception:
        raise last


def sha(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def release_tag(repo: str) -> str:
    try:
        d = json.loads(fetch(f"https://api.github.com/repos/{repo}/releases/latest"))
        return d.get("tag_name") or "?"
    except Exception:
        return "?"


def local_name(slug: str, url: str) -> str:
    """上游文件名 → 本仓约定名：request.bundle.js → <slug>-request.js"""
    base = os.path.basename(urllib.parse.urlparse(url).path) or "script.js"
    if base.endswith(".bundle.js"):
        base = base[: -len(".bundle.js")] + ".js"
    return f"{slug}-{base}"


def rel_url(directory: str, filename: str) -> str:
    return RAW + urllib.parse.quote(f"{directory}/{filename}")


def read_origin_links(d: str) -> dict:
    """从模块根目录 README.md 读原链接（含旧版写在 上游/README.md 的兼容）。"""
    for fp in (os.path.join(ROOT, d, "README.md"),
               os.path.join(ROOT, d, "上游", "README.md")):
        if not os.path.exists(fp):
            continue
        text = open(fp, encoding="utf-8").read()
        mod = re.search(r"上游模块[（(]?原链接[）)]?[：:]\s*(\S+)", text)
        if not mod:
            mod = re.search(r"^- *上游模块[：:]\s*(\S+)", text, re.M)
        scripts = re.findall(r"上游脚本[：:]\s*(\S+)", text)
        if mod or scripts:
            return {"module": mod.group(1) if mod else None, "scripts": scripts}
    return {}


def build(spec: dict) -> tuple[dict, str]:
    """根目录放本仓模块/脚本，上游/ 放上游副本/原件。

    - 根 <模块>：script-path → 根 <slug>-<脚本>.js
    - 上游/原版-<模块>：script-path → 上游/原版-<脚本>.js
    - 原链接与 sha256 写在根目录 README.md
    """
    repo, d, slug = spec["repo"], spec["dir"], spec["slug"]
    origin = read_origin_links(d)

    sg_url = origin.get("module") or spec.get("url") or \
        f"https://github.com/{repo}/releases/latest/download/{spec['asset']}"
    tag = release_tag(repo) if spec.get("asset") else "-"

    raw_bytes = fetch(sg_url)
    raw_sg = raw_bytes.decode("utf-8")
    m = VERSION.search(raw_sg)
    version = m.group(1) if m else (tag if tag != "-" else sha(raw_bytes)[:8])

    files, script_rows = {}, []
    src_name = spec.get("asset") or os.path.basename(urllib.parse.urlparse(sg_url).path)

    # 脚本：优先 README 记录的原链接，其次上游模块里的 script-path
    script_urls = [u for u in (origin.get("scripts") or []) if "NetWork-Module" not in u]
    if not script_urls:
        script_urls = [u for u in sorted(set(UA_SCRIPT.findall(raw_sg)))
                       if "NetWork-Module" not in u]

    root_text = raw_sg          # 根模块：脚本 → 根目录脚本
    up_text = raw_sg            # 上游副本：脚本 → 上游/原版-脚本
    for url in script_urls:
        body = fetch(url)
        base = os.path.basename(urllib.parse.urlparse(url).path) or "script.js"
        if base.endswith(".bundle.js"):
            base = base[: -len(".bundle.js")] + ".js"
        name = f"{slug}-{base}"
        files[f"{d}/{name}"] = body
        files[f"{d}/上游/原版-{base}"] = body
        script_rows.append((base, body, url))
        root_text = root_text.replace(url, rel_url(d, name))
        up_text = up_text.replace(url, rel_url(f"{d}/上游", f"原版-{base}"))

    # 模块资产（data="...json"）
    for url in sorted(set(UA_DATA.findall(raw_sg))):
        if "NetWork-Module" in url:
            continue
        body = fetch(url)
        base = os.path.basename(urllib.parse.urlparse(url).path) or "asset.json"
        files[f"{d}/{base}"] = body
        files[f"{d}/上游/原版-{base}"] = body
        script_rows.append((base, body, url))
        root_text = root_text.replace(url, rel_url(d, base))
        up_text = up_text.replace(url, rel_url(f"{d}/上游", f"原版-{base}"))

    files[f"{d}/上游/原版-{src_name}"] = up_text.encode()

    root_text = CATEGORY.sub(f"#!category = {spec['category']}", hoist_name(root_text), count=1)
    files[f"{d}/{spec['local_sg']}"] = root_text.encode()

    # 根 README：原链接 + 哈希 + 结构说明
    srows = "\n".join(f"- 上游脚本：{u}" for _, _, u in script_rows) or "- 上游脚本：（无）"
    listing = "\n".join(f"- `{os.path.basename(x)}`" for x in sorted(files)
                        if x.startswith(f"{d}/") and "/上游/" not in x)
    upling = "\n".join(f"- `{os.path.basename(x)}`" for x in sorted(files)
                        if x.startswith(f"{d}/上游/"))
    readme = f"""# {spec['note'].split('：')[0] if '：' in spec['note'] else spec['note']}

## 说明

{spec['note']}。

## 文件

{listing}
- `上游/` —— 上游原件与副本：
{upling}

## 安装

- Surge：`{rel_url(d, spec['local_sg'])}`

## 来源

- 类型：{spec.get('type', '上游本地化')}
- 上游：`{repo}`
- 上游模块（原链接）：{sg_url}
{srows}
- 上游版本：{version}（tag `{tag}`）
- 上游模块原件 sha256：`{sha(raw_bytes)}`（{len(raw_bytes)} B）

### 链接怎么走

- 根目录 `{spec['local_sg']}` 的 `script-path` → 根目录脚本（本仓地址）
- `上游/原版-{src_name}` 的 `script-path` → `上游/原版-<脚本>`（本仓地址，便于整份对照）
- 每天的工作流按本节记录的原链接抓取、比对 sha256

## 维护记录

- 自动生成，改动来自上游或 `tools/sync_upstream_modules.py`
"""
    files[f"{d}/README.md"] = readme.encode()
    return files, version


def watch(spec: dict, check: bool) -> bool:
    """只探测上游是否变化，不改动任何会生效的文件。"""
    d = spec["dir"]
    print(f"[{spec['repo'] or spec['id']}] （只探测）")
    marker = os.path.join(ROOT, d, "上游", "上游更新.md")
    old = open(marker, encoding="utf-8").read() if os.path.exists(marker) else ""
    prev = dict(re.findall(r"\| `([^`]+)` \| `([0-9a-f]{64})` \|", old))

    rows, changed = [], []
    orig_dir = os.path.join(ROOT, d, "上游")
    os.makedirs(orig_dir, exist_ok=True)
    for url in spec["watch"]:
        try:
            body = fetch(url)
        except Exception as exc:
            rows.append((url, "抓取失败", str(exc)[:40]))
            continue
        h = sha(body)
        rows.append((url, h, len(body)))
        # 上游原件也留一份，按 AGENTS §1.4 形态 B 存成 原版-*
        base = os.path.basename(urllib.parse.urlparse(url).path) or "upstream.bin"
        orig = os.path.join(orig_dir, "原版-" + base)
        if not os.path.exists(orig) or sha(open(orig, "rb").read()) != h:
            open(orig, "wb").write(body)
            print("  存原件", os.path.relpath(orig, ROOT))
        if url in prev and prev[url] != h:
            changed.append(url)

    lines = [f"# 上游探测：{spec['note']}", "",
             f"- 检查时间：{time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime())}",
             f"- 方式：只比对 sha256，不改动本地文件（本模块为二改，自动覆盖会丢本地改动）", "",
             "| 地址 | sha256 | 大小 |", "| --- | --- | --- |"]
    lines += [f"| {u} | `{h}` | {sz} |" if len(h) == 64 else f"| {u} | {h} | {sz} |"
              for u, h, sz in rows]
    if changed:
        lines += ["", "## 有更新", ""] + [f"- {u}" for u in changed]
        print("  上游有变化：" + "、".join(os.path.basename(u) for u in changed))
    else:
        print("  上游无变化" if prev else "  首次记录基线")
    new = "\n".join(lines) + "\n"
    if new == old:
        return False
    if check:
        print("  （--check，未写入）")
        return True
    os.makedirs(os.path.dirname(marker), exist_ok=True)
    open(marker, "w", encoding="utf-8").write(new)

    src = os.path.join(ROOT, d, "上游", "README.md")
    if not os.path.exists(src):
        lines = [f"# 上游来源：{spec['repo'] or spec['id']}", "",
                 f"- 类型：二改（{spec['note']}）",
                 "- 只探测不覆盖：本仓结构已与上游分叉，自动覆盖会丢本地实现", "",
                 "## 探测地址", ""]
        lines += [f"- {u}" for u in spec["watch"]]
        open(src, "w", encoding="utf-8").write("\n".join(lines) + "\n")
        print("  补 README.md")
    print("  已更新", os.path.relpath(marker, ROOT))
    return True


def apply(spec: dict, check: bool) -> bool:
    d = spec["dir"]
    print(f"[{spec['repo']}]")
    files, version = build(spec)

    changed, same = [], 0
    for rel, body in files.items():
        p = os.path.join(ROOT, rel)
        if os.path.exists(p) and open(p, "rb").read() == body:
            same += 1
            continue
        changed.append(rel)

    # 清理不在清单里的旧文件（只动模块根目录与本模块 上游/ 的原件）
    keep = {os.path.basename(x) for x in files}
    for sub in (d, f"{d}/上游"):
        full = os.path.join(ROOT, sub)
        if not os.path.isdir(full):
            continue
        for fn in os.listdir(full):
            fp = os.path.join(full, fn)
            if not os.path.isfile(fp) or fn in keep:
                continue
            changed.append(os.path.join(sub, fn))

    if not changed:
        print(f"  已是 v{version}，{same} 个文件一致，无需改动")
        return False

    print(f"  v{version}：{len(changed)} 个文件待更新")
    if check:
        for c in sorted(changed):
            print("   -", c)
        return True

    for rel in sorted(changed):
        p = os.path.join(ROOT, rel)
        if rel in files:
            os.makedirs(os.path.dirname(p), exist_ok=True)
            open(p, "wb").write(files[rel])
            print("   +", rel)
        elif os.path.exists(p):
            os.remove(p)
            print("   -", rel)
    return True


def main():
    check = "--check" in sys.argv
    only = None
    if "--only" in sys.argv:
        only = sys.argv[sys.argv.index("--only") + 1]
    total = 0
    for spec in MODULES:
        if only and spec["id"] != only:
            continue
        fn = watch if spec.get("watch") else apply
        if fn(spec, check):
            total += 1
    print(f"\n完成：{total} 个模块有变化" + ("（--check，未写入）" if check else ""))


if __name__ == "__main__":
    main()
