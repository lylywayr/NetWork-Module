/*
 * 中国联通 App 净化脚本 (Surge)
 * 适用版本：中国联通 iOS 13.x（基于实机抓包与前端源码精准适配）
 * 功能：
 *  - 去除开屏广告、首页「附近 闪送」/弹窗/悬浮窗/顶栏营销动图/大促轮播/专属优惠/OMO卡片/底部瀑布流与兜底卡片/热搜词
 *  - 还原底栏第 3 栏「送话费」广告图标为干净的「商城」图标
 *  - 去除服务页营销位
 *  - 净化「我的」页：保留「我的套餐/家庭/副卡/合约/云盘」与「我的订单」，彻底隐藏「装宽带」横幅、右侧「套餐升级」、「我的设备」、底部两排推广图标、「到期积分」、「我的钱包/借钱」与红点
 *  - 内置「我的 → 净化设置」可视化开关面板，实时持久化至 Surge 本地存储
 *  - 本仓扩展：另注入「我的 → 福利中心」面板（活动独立开关 + 签到情况 + 领取/获奖记录 + 未接入活动说明，读取 /unicompure/get|state|save）
 */

const STORE_KEY = "UNICOM_PURE_SETTINGS";
const SIGN_ACCOUNTS_KEY = "UNICOM_SIGN_ACCOUNTS_V1";

const DEFAULT_OPTS = {
  EnableAdClean: true,
  EnableSign: true,
  SignCapture: true,
  EnableTask: true,
  EnableLottery: true,
  EnableExchange: true,
  EnableSignDouble: true,
  EnableMonthGift: true,
  EnableMonthLottery: true,
  EnableBigWheel: true,
  EnableExchangeTask: true,
  EnableFloatingTask: true,
  HideNearbyTab: true,
  HideHomeTabs: true,
  HideHomeFeed: true,
  HideReminder: false,
  HideMyDevice: true,
  HideMyPoints: true,
  HideMyWallet: true,
  HideMyGrid: true,
};

const OPT_KEYS = Object.keys(DEFAULT_OPTS);

function safeParse(str) {
  try {
    return JSON.parse(str);
  } catch (e) {
    return null;
  }
}

function isPlainObj(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function toBool(v) {
  if (typeof v === "boolean") return v;
  const s = String(v).trim().toLowerCase();
  if (s === "true" || s === "1" || s === "yes") return true;
  if (s === "false" || s === "0" || s === "no") return false;
  return null;
}

function parseRawArgMap(raw) {
  const map = {};
  if (typeof raw !== "string" || !raw.trim()) return map;
  raw.split("&").forEach((pair) => {
    const idx = pair.indexOf("=");
    if (idx <= 0) return;
    const k = decodeURIComponent(pair.slice(0, idx).trim());
    const v = decodeURIComponent(pair.slice(idx + 1).trim());
    if (k) map[k] = v;
  });
  return map;
}

function parseArgs(raw) {
  const opts = Object.assign({}, DEFAULT_OPTS);
  const map = parseRawArgMap(raw);
  Object.keys(map).forEach((k) => {
    const v = toBool(map[k]);
    if (k in opts && v !== null) opts[k] = v;
  });
  return opts;
}

const RAW_ARG_STR = typeof $argument === "string" ? $argument : "";
const WITH_SIGN = toBool(parseRawArgMap(RAW_ARG_STR).WithSign) === true;

function readStoredSettings() {
  try {
    if (typeof $persistentStore === "undefined" || !$persistentStore || typeof $persistentStore.read !== "function") {
      return null;
    }
    const raw = $persistentStore.read(STORE_KEY);
    if (!raw) return null;
    const parsed = safeParse(raw);
    return isPlainObj(parsed) ? parsed : null;
  } catch (e) {
    return null;
  }
}

function writeStoredSettings(data) {
  try {
    if (typeof $persistentStore === "undefined" || !$persistentStore || typeof $persistentStore.write !== "function") {
      return { ok: false, err: "当前客户端不支持本地存储" };
    }
    const serialized = JSON.stringify(data);
    const written = $persistentStore.write(serialized, STORE_KEY);
    if (written === false) {
      return { ok: false, err: "存储写入返回false" };
    }
    const verify = $persistentStore.read(STORE_KEY);
    if (verify !== serialized) {
      return { ok: false, err: "回读校验失败" };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, err: "存储异常: " + (e && e.message ? e.message : String(e)) };
  }
}

function getSignAccountCount() {
  try {
    if (typeof $persistentStore === "undefined" || !$persistentStore || typeof $persistentStore.read !== "function") {
      return 0;
    }
    const raw = $persistentStore.read(SIGN_ACCOUNTS_KEY);
    if (!raw) return 0;
    const arr = safeParse(raw);
    return Array.isArray(arr) ? arr.filter((x) => isPlainObj(x) && x.v === 3 && (x.cookie || x.onlineBody)).length : 0;
  } catch (e) {
    return 0;
  }
}

function clearSignAccounts() {
  try {
    if (typeof $persistentStore === "undefined" || !$persistentStore || typeof $persistentStore.write !== "function") {
      return { ok: false, err: "当前客户端不支持本地存储" };
    }
    const written = $persistentStore.write("[]", SIGN_ACCOUNTS_KEY);
    if (written === false) {
      return { ok: false, err: "清空写入失败" };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, err: "清空异常: " + (e && e.message ? e.message : String(e)) };
  }
}

function loadEffectiveOpts() {
  const merged = parseArgs(RAW_ARG_STR);
  const saved = readStoredSettings();
  if (saved) {
    OPT_KEYS.forEach((k) => {
      const b = toBool(saved[k]);
      if (b !== null) merged[k] = b;
    });
  }
  return merged;
}

const OPTS = loadEffectiveOpts();

function jsonResp(status, payload) {
  return {
    response: {
      status: status || 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
      body: JSON.stringify(payload),
    },
  };
}

function handleSettingsRequest(url) {
  if (/\/unicompure\/clear_sign(\?|$)/.test(url)) {
    const res = clearSignAccounts();
    if (!res.ok) return $done(jsonResp(200, { ok: false, err: res.err }));
    return $done(jsonResp(200, { ok: true, count: 0 }));
  }

  if (/\/unicompure\/get(\?|$)/.test(url)) {
    return $done(jsonResp(200, { ok: true, opts: OPTS }));
  }

  if (/\/unicompure\/state(\?|$)/.test(url)) {
    let st = null;
    try {
      const raw = $persistentStore.read("UNICOM_SIGN_STATE");
      if (raw) st = safeParse(raw);
    } catch (e) {}
    return $done(jsonResp(200, { ok: true, state: st }));
  }

  if (/\/unicompure\/reset(\?|$)/.test(url)) {
    const defaults = parseArgs(RAW_ARG_STR);
    const res = writeStoredSettings(defaults);
    if (!res.ok) return $done(jsonResp(200, { ok: false, err: res.err }));
    return $done(jsonResp(200, { ok: true, opts: defaults }));
  }

  if (/\/unicompure\/save(\?|$)/.test(url)) {
    const rawBody = ($request && $request.body) || "";
    const incoming = safeParse(rawBody);
    if (!isPlainObj(incoming)) {
      return $done(jsonResp(200, { ok: false, err: "未收到有效参数" }));
    }
    const next = loadEffectiveOpts();
    OPT_KEYS.forEach((k) => {
      if (k in incoming) {
        const b = toBool(incoming[k]);
        if (b !== null) next[k] = b;
      }
    });
    const res = writeStoredSettings(next);
    if (!res.ok) return $done(jsonResp(200, { ok: false, err: res.err }));
    return $done(jsonResp(200, { ok: true, opts: next }));
  }

  return $done({});
}

function buildNoCacheHeaders(origHeaders) {
  const headers = {};
  if (isPlainObj(origHeaders)) {
    Object.keys(origHeaders).forEach((k) => {
      const lk = k.toLowerCase();
      if (
        lk === "content-length" ||
        lk === "content-encoding" ||
        lk === "etag" ||
        lk === "last-modified" ||
        lk === "cache-control"
      ) {
        return;
      }
      headers[k] = origHeaders[k];
    });
  }
  headers["Cache-Control"] = "no-cache, no-store, must-revalidate";
  return headers;
}

function injectIntoHead(html, snippet) {
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, snippet + "</head>");
  }
  return snippet + html;
}

function cleanHomeJingxuanHtml(html) {
  if (!OPTS.EnableAdClean || !OPTS.HideHomeFeed || typeof html !== "string") return null;
  const style =
    '<style id="unicom-pure-home">' +
    "#loadmon,#app{display:none!important;height:0!important;overflow:hidden!important}" +
    "html,body{margin:0!important;padding:0!important;height:0!important;min-height:0!important;max-height:0!important;overflow:hidden!important;background:transparent!important}" +
    "</style>";
  return injectIntoHead(html, style);
}

const WELFARE_SCRIPT = "<script>(function(){\nif(window.__unicomWelfareLoaded)return;window.__unicomWelfareLoaded=true;\nvar ACT_GROUPS=[\n{title:'签到',items:[\n['EnableSign','自动签到','每天自动完成签到中心签到'],\n['EnableSignDouble','签到翻倍','后端下发 doubleBtn.taskId 时自动提交翻倍'],\n['EnableMonthGift','月签有礼','自动领取月签任务奖励（连续 3 个月话费红包）']\n]},\n{title:'任务',items:[\n['EnableTask','每日任务','taskList 全部任务自动完成 + 领话费红包'],\n['EnableExchangeTask','兑换页任务','兑换页任务自动完成并领奖'],\n['EnableFloatingTask','浮窗任务','首页浮窗任务自动完成并领奖']\n]},\n{title:'抽奖',items:[\n['EnableMonthLottery','月签抽奖','每月月签抽奖'],\n['EnableBigWheel','大转盘','六宫格大转盘（消耗话费红包，每日≤3 次）']\n]},\n{title:'兑换',items:[\n['EnableExchange','话费券兑换','话费红包余额足够且正在抢兑时自动兑换话费抵扣券']\n]},\n{title:'其它',items:[\n['SignCapture','抓取签到凭证','打开签到页时自动抓取账号凭证（关掉后不再抓新账号）']\n]}\n];\nvar MANUAL_ACTS=[\n['福利月月冲（活动中心）','联通 App → 活动中心 → 福利月月冲：每日签到礼、月月登录礼抽奖、充值礼领券；小程序加密包 + APPLET 私有签名，暂未接入自动，需手动。'],\n['通通乡村','农事种植小游戏：每日签到、任务领碳能量；需沃支付登录态，暂未接入自动，需手动。'],\n['积分商城 / 权益超市','App 内的积分兑换与权益活动，暂不自动。']\n];\nvar ICON=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='11' fill='%23e60012'/%3E%3Ctext x='12' y='17' font-size='13' text-anchor='middle' fill='%23fff'%3E%E7%A6%8F%3C/text%3E%3C/svg%3E\";\nvar CSS=\"#unicom-welf-mask{position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(0,0,0,.55);z-index:99998;display:none;}#unicom-welf-mask.show{display:block;}#unicom-welf-sheet{position:absolute;left:0;right:0;bottom:0;top:6%;background:#f2f3f5;border-radius:16px 16px 0 0;display:flex;flex-direction:column;overflow:hidden;}#unicom-welf-sheet .uw-hd{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;background:#fff;border-bottom:1px solid #eee;flex:none;}#unicom-welf-sheet .uw-hd-t{font-size:17px;font-weight:600;color:#222;}#unicom-welf-sheet .uw-hd-x{border:0;background:#f2f3f5;color:#666;font-size:20px;line-height:28px;width:28px;height:28px;border-radius:50%;}#unicom-welf-sheet .uw-bd{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 12px 20px;}#unicom-welf-sheet .uw-title{font-size:12px;color:#888;margin:10px 4px 6px;}#unicom-welf-sheet .uw-card{background:#fff;border-radius:12px;padding:6px 12px;margin-bottom:6px;}#unicom-welf-sheet .uw-row{display:flex;align-items:center;justify-content:space-between;padding:9px 0;border-bottom:1px solid #f3f3f3;}#unicom-welf-sheet .uw-row:last-child{border-bottom:0;}#unicom-welf-sheet .uw-name{font-size:15px;color:#222;}#unicom-welf-sheet .uw-desc{font-size:11px;color:#999;margin-top:2px;}#unicom-welf-sheet .uw-acc{font-size:13px;color:#333;padding:8px 0;border-bottom:1px dashed #eee;line-height:1.6;}#unicom-welf-sheet .uw-acc:last-child{border-bottom:0;}#unicom-welf-sheet .uw-muted{font-size:12px;color:#999;padding:8px 0;line-height:1.6;}#unicom-welf-sheet .uw-rec{font-size:12px;color:#555;padding:7px 0;border-bottom:1px dashed #eee;line-height:1.5;}#unicom-welf-sheet .uw-rec:last-child{border-bottom:0;}#unicom-welf-sheet .uw-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#ccc;margin-right:5px;vertical-align:1px;}#unicom-welf-sheet .uw-dot.ok{background:#00b578;}#unicom-welf-sheet .uw-ft{display:flex;gap:10px;padding:10px 14px;background:#fff;border-top:1px solid #eee;flex:none;}#unicom-welf-sheet .uw-btn{flex:1;border:0;border-radius:10px;padding:11px 0;font-size:15px;}#unicom-welf-sheet .uw-btn-re{background:#f2f3f5;color:#333;}#unicom-welf-sheet .uw-btn-save{background:#e60012;color:#fff;}#unicom-welf-toast{position:fixed;left:50%;bottom:120px;transform:translateX(-50%);background:rgba(0,0,0,.78);color:#fff;font-size:13px;padding:8px 16px;border-radius:18px;z-index:100000;display:none;max-width:80%;text-align:center;}#unicom-welf-sheet .uw-sw{position:relative;display:inline-block;width:44px;height:24px;flex:none;margin-left:10px;}#unicom-welf-sheet .uw-sw input{display:none;}#unicom-welf-sheet .uw-sl{position:absolute;left:0;top:0;right:0;bottom:0;background:#ddd;border-radius:12px;transition:.2s;}#unicom-welf-sheet .uw-sl:before{content:'';position:absolute;width:20px;height:20px;left:2px;top:2px;background:#fff;border-radius:50%;transition:.2s;}#unicom-welf-sheet .uw-sw input:checked+.uw-sl{background:#e60012;}#unicom-welf-sheet .uw-sw input:checked+.uw-sl:before{transform:translateX(20px);}\";\nfunction esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;');}\nfunction maskMobile(m){m=String(m||'');if(m.length<7)return m;return m.slice(0,3)+'****'+m.slice(-4);}\nfunction pad2(n){return n<10?'0'+n:''+n;}\nfunction fmtTs(ts){var d=new Date(ts);return pad2(d.getMonth()+1)+'-'+pad2(d.getDate())+' '+pad2(d.getHours())+':'+pad2(d.getMinutes());}\nfunction toast(msg){var t=document.getElementById('unicom-welf-toast');if(!t){t=document.createElement('div');t.id='unicom-welf-toast';document.body.appendChild(t);}t.textContent=msg;t.style.display='block';clearTimeout(t._tm);t._tm=setTimeout(function(){t.style.display='none';},2200);}\nfunction ensureStyle(){if(document.getElementById('unicom-welf-style'))return;var st=document.createElement('style');st.id='unicom-welf-style';st.textContent=CSS;(document.head||document.documentElement).appendChild(st);}\nvar STATE=null,OPTS=null;\nfunction render(){\nvar mask=document.getElementById('unicom-welf-mask');if(!mask)return;\nvar bd=mask.querySelector('.uw-bd');\nvar html='';\nhtml+='<div class=\"uw-title\">今日签到情况</div><div class=\"uw-card\">';\nif(!STATE){\nhtml+='<div class=\"uw-muted\">暂无运行记录。定时任务每天 08:15 自动执行（Surge 脚本 Unicom-Sign-Task），也可在 Surge 里手动运行一次。</div>';\n}else{\nhtml+='<div class=\"uw-muted\">最近执行：'+esc(STATE.timeText||'')+'</div>';\nvar accs=Array.isArray(STATE.accounts)?STATE.accounts:[];\nif(!accs.length)html+='<div class=\"uw-muted\">本次运行没有账号结果（可能未抓到凭证或登录态失效）</div>';\nfor(var i=0;i<accs.length;i++){var a=accs[i];\nhtml+='<div class=\"uw-acc\"><span class=\"uw-dot '+(a.todaySigned?'ok':'')+'\"></span><b>'+esc(maskMobile(a.mobile))+'</b>　'+(a.todaySigned?'今日已签':'今日未签')+(a.streak?'　连签 '+esc(a.streak)+' 天':'')+(a.hongbao!=null?'　话费红包 '+esc(a.hongbao)+' 元':'')+(a.jifen!=null?'　积分 '+esc(a.jifen):'')+'</div>';\n}\n}\nhtml+='</div>';\nhtml+='<div class=\"uw-title\">活动开关</div><div class=\"uw-card\">';\nvar first=true;\nfor(var g=0;g<ACT_GROUPS.length;g++){var grp=ACT_GROUPS[g];\nif(!first)html+='<div style=\"height:8px\"></div>';\nhtml+='<div style=\"font-size:12px;color:#e60012;padding:8px 0 2px;font-weight:600\">'+esc(grp.title)+'</div>';first=false;\nfor(var j=0;j<grp.items.length;j++){var it=grp.items[j];var k=it[0];\nvar on=OPTS?!!OPTS[k]:true;\nhtml+='<div class=\"uw-row\"><div><div class=\"uw-name\">'+esc(it[1])+'</div><div class=\"uw-desc\">'+esc(it[2])+'</div></div><label class=\"uw-sw\"><input type=\"checkbox\" data-k=\"'+k+'\"'+(on?' checked':'')+'><span class=\"uw-sl\"></span></label></div>';\n}\n}\nhtml+='</div>';\nhtml+='<div class=\"uw-title\">领取记录 / 获奖记录</div><div class=\"uw-card\">';\nvar recs=STATE&&Array.isArray(STATE.records)?STATE.records:[];\nif(!recs.length){html+='<div class=\"uw-muted\">暂无记录（每天自动执行后，签到/领奖/中奖结果会记录在这里）</div>';}\nelse{for(var r=recs.length-1;r>=0&&r>=recs.length-40;r--){var rec=recs[r];\nhtml+='<div class=\"uw-rec\">'+esc(fmtTs(rec.ts))+' · '+esc(maskMobile(rec.mobile))+' · '+esc(rec.text)+'</div>';}\n}\nhtml+='</div>';\nhtml+='<div class=\"uw-title\">未接入自动（需手动）</div><div class=\"uw-card\">';\nfor(var m=0;m<MANUAL_ACTS.length;m++){\nhtml+='<div class=\"uw-row\" style=\"display:block\"><div class=\"uw-name\">'+esc(MANUAL_ACTS[m][0])+'</div><div class=\"uw-desc\" style=\"line-height:1.6\">'+esc(MANUAL_ACTS[m][1])+'</div></div>';\n}\nhtml+='</div>';\nbd.innerHTML=html;\n}\nfunction ensureModal(){\nvar mask=document.getElementById('unicom-welf-mask');if(mask)return mask;\nensureStyle();\nmask=document.createElement('div');mask.id='unicom-welf-mask';\nmask.innerHTML='<div id=\"unicom-welf-sheet\"><div class=\"uw-hd\"><span class=\"uw-hd-t\">中国联通 · 福利中心</span><button class=\"uw-hd-x\" type=\"button\">×</button></div><div class=\"uw-bd\"><div class=\"uw-muted\">加载中…</div></div><div class=\"uw-ft\"><button class=\"uw-btn uw-btn-re\" type=\"button\" id=\"uw-refresh\">刷新</button><button class=\"uw-btn uw-btn-save\" type=\"button\" id=\"uw-save\">保存开关</button></div></div>';\nmask.addEventListener('click',function(ev){if(ev.target===mask)mask.classList.remove('show');});\nmask.querySelector('.uw-hd-x').addEventListener('click',function(){mask.classList.remove('show');});\nmask.querySelector('#uw-refresh').addEventListener('click',function(){loadData(true);});\nmask.querySelector('#uw-save').addEventListener('click',function(){\nvar next={};var inputs=mask.querySelectorAll('input[data-k]');\nfor(var i=0;i<inputs.length;i++)next[inputs[i].getAttribute('data-k')]=!!inputs[i].checked;\nfetch('/unicompure/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(next)})\n.then(function(r){return r.json();})\n.then(function(d){if(d&&d.ok){OPTS=d.opts||next;toast('已保存，下次执行生效');}else{toast('保存失败：'+((d&&d.err)||'未知错误'));}})\n.catch(function(e){toast('保存失败：'+(e&&e.message?e.message:'请求异常'));});\n});\ndocument.body.appendChild(mask);\nreturn mask;\n}\nfunction loadData(show){\nvar mask=ensureModal();\nPromise.all([\nfetch('/unicompure/get').then(function(r){return r.json();}).catch(function(){return null;}),\nfetch('/unicompure/state').then(function(r){return r.json();}).catch(function(){return null;})\n]).then(function(arr){\nif(arr[0]&&arr[0].ok)OPTS=arr[0].opts||OPTS;\nif(arr[1]&&arr[1].ok)STATE=arr[1].state||STATE;\nrender();\nif(show)toast('已刷新');\n}).catch(function(){render();});\n}\nfunction openWelfare(ev){if(ev){ev.preventDefault();ev.stopPropagation();}ensureModal().classList.add('show');loadData(false);}\nfunction findOrderTile(orderCard){\nvar all=orderCard.querySelectorAll('div,span,p,a');\nvar labelEl=null;\nfor(var i=0;i<all.length;i++){var n=all[i];\nif(n.children.length===0&&(n.textContent||'').replace(/\\s+/g,'')==='我的订单'){labelEl=n;break;}\n}\nif(!labelEl)return null;\nvar cur=labelEl.parentElement;\nfor(var depth=0;depth<4&&cur&&cur!==orderCard;depth++){\nvar imgs=cur.querySelectorAll('img');\nif(imgs.length===1&&cur.parentElement)return cur;\ncur=cur.parentElement;\n}\nreturn null;\n}\nfunction mount(root){\nif(document.getElementById('unicom-welfare-entry'))return true;\nvar kids=root.children;\nfor(var i=0;i<kids.length;i++){\nvar el=kids[i];\nif(!el||el.id==='myPackage'||(el.classList&&el.classList.contains('allbox')))continue;\nif((el.textContent||'').indexOf('我的订单')===-1)continue;\nvar tile=findOrderTile(el);\nif(!tile||!tile.parentElement)return false;\nvar clone=tile.cloneNode(true);\nclone.id='unicom-welfare-entry';\nvar img=clone.querySelector('img');\nif(img){img.src=ICON;img.removeAttribute('data-src');}\nvar leaves=clone.querySelectorAll('div,span,p,a');\nfor(var j=0;j<leaves.length;j++){\nif(leaves[j].children.length===0&&(leaves[j].textContent||'').replace(/\\s+/g,'')==='我的订单')leaves[j].textContent='福利中心';\n}\nvar dots=clone.querySelectorAll('[class*=\"red\"],[class*=\"dot\"],[class*=\"badge\"],[class*=\"corner\"],[class*=\"mark\"],[class*=\"tip\"]');\nfor(var d=0;d<dots.length;d++){if(dots[d]!==img&&dots[d].textContent!=='福利中心')dots[d].style.display='none';}\nclone.addEventListener('click',openWelfare,true);\nvar anchor=tile;\nvar pure=document.getElementById('unicom-pure-entry');\nif(pure&&pure.parentElement===tile.parentElement)anchor=pure;\ntile.parentElement.insertBefore(clone,anchor.nextSibling);\ntry{var box=tile.parentElement;var cs=window.getComputedStyle(box);if(box.children.length<=3&&(cs.justifyContent==='space-between'||cs.justifyContent==='space-around')){box.style.justifyContent='flex-start';}}catch(e){}\nreturn true;\n}\nreturn false;\n}\nfunction ensureFallback(root){\nif(document.getElementById('unicom-welfare-entry'))return;\nvar card=document.createElement('div');card.id='unicom-welfare-entry';\ncard.style.cssText='background:#fff;border-radius:12px;margin:10px 12px;padding:14px;display:flex;justify-content:space-between;align-items:center;';\ncard.innerHTML='<span style=\"font-size:15px;color:#222\">福利中心</span><span style=\"color:#999\">›</span>';\ncard.addEventListener('click',openWelfare);\nroot.appendChild(card);\n}\nfunction attempt(){\nvar root=document.querySelector('.mypage');\nif(!root)return false;\nif(document.getElementById('unicom-welfare-entry'))return true;\nreturn mount(root);\n}\nvar mo=new MutationObserver(function(){try{if(attempt()&&mo)mo.disconnect();}catch(e){}});\nfunction boot(){try{attempt();}catch(e){}try{mo.observe(document.documentElement,{childList:true,subtree:true});}catch(e){}}\nif(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot);}else{boot();}\nsetTimeout(function(){try{if(!document.getElementById('unicom-welfare-entry')){var root=document.querySelector('.mypage');if(root)ensureFallback(root);}}catch(e){}},1200);\n})();</script>";

function cleanMyInfoHtml(html) {
  if (typeof html !== "string") return null;

  const baseCss =
    "#unicom-pure-entry.up-fallback{" +
    "margin:12px 12px 0;padding:14px 16px;background:#fff;border-radius:12px;" +
    "display:flex;align-items:center;justify-content:space-between;" +
    "box-shadow:0 1px 4px rgba(0,0,0,.04);cursor:pointer;-webkit-tap-highlight-color:transparent;" +
    "font-family:-apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif;box-sizing:border-box}" +
    "#unicom-pure-entry.up-fallback .up-l{display:flex;align-items:center;gap:10px}" +
    "#unicom-pure-entry.up-fallback .up-ic{width:24px;height:24px;display:block;flex-shrink:0}" +
    "#unicom-pure-entry.up-fallback .up-t{font-size:15px;font-weight:500;color:#222}" +
    "#unicom-pure-entry.up-fallback .up-r{font-size:16px;color:#b5b5b5;font-weight:500}" +
    "#unicom-pure-entry.up-tile{cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    "#unicom-pure-mask{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.45);" +
    "display:none;align-items:flex-end;justify-content:center;" +
    "font-family:-apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif}" +
    "#unicom-pure-mask.show{display:flex}" +
    "#unicom-pure-sheet{width:100%;max-height:84vh;background:#f5f5f7;border-radius:18px 18px 0 0;" +
    "display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box}" +
    "#unicom-pure-sheet .up-hd{display:flex;align-items:center;justify-content:space-between;" +
    "padding:14px 16px;background:#fff;border-bottom:1px solid #ececef;flex-shrink:0}" +
    "#unicom-pure-sheet .up-hd-t{font-size:16px;font-weight:600;color:#111}" +
    "#unicom-pure-sheet .up-hd-x{font-size:22px;line-height:1;color:#888;padding:0 4px;border:0;background:none}" +
    "#unicom-pure-sheet .up-bd{overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 14px 8px;flex:1;min-height:0}" +
    "#unicom-pure-sheet .up-sec{font-size:12px;color:#8e8e93;padding:4px 4px 6px;font-weight:500}" +
    "#unicom-pure-sheet .up-grp{background:#fff;border-radius:12px;overflow:hidden;margin-bottom:10px}" +
    "#unicom-pure-sheet .up-row{display:flex;align-items:center;justify-content:space-between;" +
    "padding:11px 14px;border-bottom:1px solid #f2f2f5;font-size:15px;color:#222}" +
    "#unicom-pure-sheet .up-row:last-child{border-bottom:0}" +
    "#unicom-pure-sheet .up-sw{position:relative;width:46px;height:26px;flex-shrink:0}" +
    "#unicom-pure-sheet .up-sw input{opacity:0;width:0;height:0;position:absolute}" +
    "#unicom-pure-sheet .up-sl{position:absolute;inset:0;background:#d9d9de;border-radius:26px;transition:.2s}" +
    "#unicom-pure-sheet .up-sl:before{content:'';position:absolute;width:22px;height:22px;left:2px;top:2px;" +
    "background:#fff;border-radius:50%;box-shadow:0 1px 3px rgba(0,0,0,.22);transition:.2s}" +
    "#unicom-pure-sheet .up-sw input:checked+.up-sl{background:#34c759}" +
    "#unicom-pure-sheet .up-sw input:checked+.up-sl:before{transform:translateX(20px)}" +
    "#unicom-pure-sheet .up-ft{display:flex;gap:10px;padding:10px 14px 14px;background:#f5f5f7;" +
    "border-top:1px solid #e8e8ec;flex-shrink:0}" +
    "#unicom-pure-sheet .up-btn{flex:1;height:42px;border-radius:11px;border:0;font-size:15px;font-weight:600}" +
    "#unicom-pure-sheet .up-btn-save{background:#e60012;color:#fff}" +
    "#unicom-pure-sheet .up-btn-reset{background:#fff;color:#333;border:1px solid #dcdce0}" +
    "#unicom-pure-sheet .up-cnt{font-size:14px;color:#666}" +
    "#unicom-pure-sheet .up-btn-mini{padding:5px 12px;border-radius:8px;border:1px solid #f0cfd2;background:#fff5f5;color:#d93025;font-size:13px;font-weight:500}" +
    "#unicom-pure-toast{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:100000;" +
    "background:rgba(20,20,20,.88);color:#fff;padding:10px 18px;border-radius:10px;font-size:14px;" +
    "display:none;max-width:80vw;text-align:center;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif}";

  const bannerCss =
    "#myPackage .screenTypeDiv,#myPackage .new12-box>:not(.box-left){display:none!important}" +
    "#myPackage .new12-box .box-left{max-width:100%!important;width:100%!important;flex:1!important}" +
    "#myPackage .detail-box .detail-top-box{width:100%!important;margin-right:0!important}" +
    ".mypage>:not(.allbox):not(#unicom-pure-entry):not([data-up-keep]){display:none!important}";

  // 与「我的订单」线性轮廓图标同风格的深灰极简盾牌勾线图标（#222222，线宽 1.75，圆角端点）
  const iconSvgDataUri =
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#222222" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M12 3.2L5.2 5.9v5.1c0 4.5 2.9 8.3 6.8 9.8 3.9-1.5 6.8-5.3 6.8-9.8V5.9L12 3.2z"/>' +
        '<path d="M9.1 12.1l2 2 3.9-4.1"/>' +
      "</svg>"
    );

  const initialOptsJson = JSON.stringify(OPTS);
  const bannerCssJson = JSON.stringify(bannerCss);
  const iconUriJson = JSON.stringify(iconSvgDataUri);
  const withSignJson = JSON.stringify(WITH_SIGN);
  const signCountJson = JSON.stringify(WITH_SIGN ? getSignAccountCount() : 0);

  const script =
    "<script>(function(){" +
    "var opts=" + initialOptsJson + ";" +
    "var BANNER_CSS=" + bannerCssJson + ";" +
    "var ICON_URI=" + iconUriJson + ";" +
    "var WITH_SIGN=" + withSignJson + ";" +
    "var signCount=" + signCountJson + ";" +
    "var GROUPS=[" +
    "{title:'',items:[['EnableAdClean','净化总开关']]}," +
    "{title:'首页',items:[" +
    "['HideNearbyTab','隐藏「附近 闪送」']," +
    "['HideHomeTabs','隐藏购物频道栏']," +
    "['HideHomeFeed','隐藏底部推荐流']," +
    "['HideReminder','隐藏全部服务提醒']" +
    "]}," +
    "{title:'我的',items:[" +
    "['HideMyDevice','隐藏「我的设备」']," +
    "['HideMyPoints','隐藏「到期积分」']," +
    "['HideMyWallet','隐藏「我的钱包」']," +
    "['HideMyGrid','隐藏底部推广图标']" +
    "]}" +
    "];" +
    "if(WITH_SIGN){" +
    "GROUPS.push({title:'自动签到',isSign:true,items:[" +
    "['EnableSign','启用自动签到']," +
    "['SignCapture','抓取签到凭证']" +
    "]});" +
    "}" +
    "function syncBannerStyle(){" +
    "var st=document.getElementById('unicom-pure-banner-css');" +
    "if(opts.EnableAdClean){" +
    "if(!st){st=document.createElement('style');st.id='unicom-pure-banner-css';st.textContent=BANNER_CSS;(document.head||document.documentElement).appendChild(st);}" +
    "}else if(st&&st.parentNode){st.parentNode.removeChild(st);}" +
    "}" +
    "function showToast(msg){" +
    "var t=document.getElementById('unicom-pure-toast');" +
    "if(!t){t=document.createElement('div');t.id='unicom-pure-toast';document.body.appendChild(t);}" +
    "t.textContent=msg;t.style.display='block';" +
    "clearTimeout(t._tm);t._tm=setTimeout(function(){t.style.display='none';},2200);" +
    "}" +
    "function ensureModal(){" +
    "var mask=document.getElementById('unicom-pure-mask');" +
    "if(mask)return mask;" +
    "mask=document.createElement('div');mask.id='unicom-pure-mask';" +
    "var sections='';" +
    "for(var g=0;g<GROUPS.length;g++){" +
    "var grp=GROUPS[g];" +
    "if(grp.title)sections+='<div class=\"up-sec\">'+grp.title+'</div>';" +
    "var rows='';" +
    "for(var i=0;i<grp.items.length;i++){" +
    "var k=grp.items[i][0],label=grp.items[i][1];" +
    "rows+='<div class=\"up-row\"><span>'+label+'</span><label class=\"up-sw\"><input type=\"checkbox\" data-k=\"'+k+'\"><span class=\"up-sl\"></span></label></div>';" +
    "}" +
    "if(grp.isSign){" +
    "rows+='<div class=\"up-row\"><span class=\"up-cnt\">已保存 <span id=\"up-sign-cnt\">'+signCount+'</span> 个账号</span><button id=\"up-clear-sign\" class=\"up-btn-mini\" type=\"button\">清空账号</button></div>';" +
    "}" +
    "sections+='<div class=\"up-grp\">'+rows+'</div>';" +
    "}" +
    "mask.innerHTML='<div id=\"unicom-pure-sheet\">'+" +
    "'<div class=\"up-hd\"><span class=\"up-hd-t\">中国联通 · 净化设置</span><button class=\"up-hd-x\" type=\"button\">×</button></div>'+" +
    "'<div class=\"up-bd\">'+sections+'</div>'+" +
    "'<div class=\"up-ft\"><button class=\"up-btn up-btn-reset\" type=\"button\">恢复默认</button><button class=\"up-btn up-btn-save\" type=\"button\">保存设置</button></div>'+" +
    "'</div>';" +
    "mask.addEventListener('click',function(ev){if(ev.target===mask)mask.classList.remove('show');});" +
    "mask.querySelector('.up-hd-x').addEventListener('click',function(){mask.classList.remove('show');});" +
    "var clrBtn=mask.querySelector('#up-clear-sign');" +
    "if(clrBtn){" +
    "clrBtn.addEventListener('click',function(){" +
    "if(signCount<=0){showToast('当前无已保存账号');return;}" +
    "if(!clrBtn._armed){" +
    "clrBtn._armed=true;clrBtn.textContent='确认清空';" +
    "clearTimeout(clrBtn._tm);clrBtn._tm=setTimeout(function(){clrBtn._armed=false;clrBtn.textContent='清空账号';},3500);" +
    "return;" +
    "}" +
    "clearTimeout(clrBtn._tm);clrBtn._armed=false;clrBtn.textContent='清空账号';" +
    "fetch('/unicompure/clear_sign',{method:'POST'})" +
    ".then(function(r){return r.json();})" +
    ".then(function(d){" +
    "if(d&&d.ok){signCount=0;var c=mask.querySelector('#up-sign-cnt');if(c)c.textContent='0';showToast('已清空全部签到账号');}" +
    "else{showToast('清空失败：'+((d&&d.err)||'未知错误'));}" +
    "}).catch(function(e){showToast('清空失败：'+(e&&e.message?e.message:'请求异常'));});" +
    "});" +
    "}" +
    "mask.querySelector('.up-btn-save').addEventListener('click',function(){" +
    "var next={};var inputs=mask.querySelectorAll('input[data-k]');" +
    "for(var i=0;i<inputs.length;i++)next[inputs[i].getAttribute('data-k')]=!!inputs[i].checked;" +
    "fetch('/unicompure/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(next)})" +
    ".then(function(r){return r.json();})" +
    ".then(function(d){" +
    "if(d&&d.ok){opts=d.opts||next;syncBannerStyle();sweep();mask.classList.remove('show');showToast('已保存，重启联通后全部生效');}" +
    "else{showToast('保存失败：'+((d&&d.err)||'未知错误'));}" +
    "}).catch(function(e){showToast('保存失败：'+(e&&e.message?e.message:'请求异常'));});" +
    "});" +
    "mask.querySelector('.up-btn-reset').addEventListener('click',function(){" +
    "fetch('/unicompure/reset',{method:'POST'})" +
    ".then(function(r){return r.json();})" +
    ".then(function(d){" +
    "if(d&&d.ok){opts=d.opts||opts;syncModal();syncBannerStyle();sweep();mask.classList.remove('show');showToast('已恢复默认，重启联通生效');}" +
    "else{showToast('重置失败：'+((d&&d.err)||'未知错误'));}" +
    "}).catch(function(e){showToast('重置失败：'+(e&&e.message?e.message:'请求异常'));});" +
    "});" +
    "document.body.appendChild(mask);" +
    "return mask;" +
    "}" +
    "function syncModal(){" +
    "var mask=ensureModal();var inputs=mask.querySelectorAll('input[data-k]');" +
    "for(var i=0;i<inputs.length;i++){var k=inputs[i].getAttribute('data-k');inputs[i].checked=!!opts[k];}" +
    "}" +
    "function openSettings(ev){if(ev){ev.preventDefault();ev.stopPropagation();}syncModal();ensureModal().classList.add('show');}" +
    "function findOrderTile(orderCard){" +
    "var all=orderCard.querySelectorAll('div,span,p,a');" +
    "var labelEl=null;" +
    "for(var i=0;i<all.length;i++){" +
    "var n=all[i];" +
    "if(n.children.length===0&&(n.textContent||'').replace(/\\s+/g,'')==='我的订单'){labelEl=n;break;}" +
    "}" +
    "if(!labelEl)return null;" +
    "var cur=labelEl.parentElement;" +
    "for(var depth=0;depth<4&&cur&&cur!==orderCard;depth++){" +
    "var imgs=cur.querySelectorAll('img');" +
    "if(imgs.length===1&&cur.parentElement){return cur;}" +
    "cur=cur.parentElement;" +
    "}" +
    "return null;" +
    "}" +
    "function mountBesideOrder(orderCard){" +
    "var existing=document.getElementById('unicom-pure-entry');" +
    "if(existing&&existing.classList.contains('up-tile')&&orderCard.contains(existing))return true;" +
    "var tile=findOrderTile(orderCard);" +
    "if(!tile||!tile.parentElement)return false;" +
    "if(existing&&existing.parentNode)existing.parentNode.removeChild(existing);" +
    "var clone=tile.cloneNode(true);" +
    "clone.id='unicom-pure-entry';" +
    "clone.classList.add('up-tile');" +
    "var img=clone.querySelector('img');" +
    "if(img){img.src=ICON_URI;img.removeAttribute('data-src');img.style.objectFit='contain';}" +
    "var leaves=clone.querySelectorAll('div,span,p,a');" +
    "for(var i=0;i<leaves.length;i++){" +
    "if(leaves[i].children.length===0&&(leaves[i].textContent||'').replace(/\\s+/g,'')==='我的订单'){leaves[i].textContent='净化设置';}" +
    "}" +
    "var dots=clone.querySelectorAll('[class*=\"red\"],[class*=\"dot\"],[class*=\"badge\"],[class*=\"corner\"],[class*=\"mark\"],[class*=\"tip\"]');" +
    "for(var j=0;j<dots.length;j++){if(dots[j]!==img&&dots[j].textContent!=='净化设置')dots[j].style.display='none';}" +
    "clone.addEventListener('click',openSettings,true);" +
    "var box=tile.parentElement;" +
    "box.insertBefore(clone,tile.nextSibling);" +
    "try{var cs=window.getComputedStyle(box);if(box.children.length<=2&&(cs.justifyContent==='space-between'||cs.justifyContent==='space-around')){box.style.justifyContent='flex-start';}}catch(e){}" +
    "return true;" +
    "}" +
    "function ensureFallbackEntry(root){" +
    "if(document.getElementById('unicom-pure-entry'))return;" +
    "var card=document.createElement('div');card.id='unicom-pure-entry';card.className='up-fallback';" +
    "card.innerHTML='<div class=\"up-l\"><img class=\"up-ic\" src=\"'+ICON_URI+'\" alt=\"\"><span class=\"up-t\">净化设置</span></div><span class=\"up-r\">›</span>';" +
    "card.addEventListener('click',openSettings);" +
    "root.appendChild(card);" +
    "}" +
    "function setKeep(el,keep){" +
    "if(keep){el.setAttribute('data-up-keep','1');el.style.removeProperty('display');}" +
    "else{el.removeAttribute('data-up-keep');}" +
    "}" +
    "function sweep(){" +
    "syncBannerStyle();" +
    "var root=document.querySelector('.mypage');if(!root)return;" +
    "var on=!!opts.EnableAdClean;" +
    "var kids=root.children;" +
    "var mounted=false;" +
    "for(var i=0;i<kids.length;i++){" +
    "var el=kids[i];if(!el||el.id==='myPackage'||el.id==='unicom-pure-entry'||(el.classList&&el.classList.contains('allbox')))continue;" +
    "var txt=(el.textContent||'');" +
    "if(txt.indexOf('我的订单')!==-1){" +
    "setKeep(el,true);" +
    "if(mountBesideOrder(el))mounted=true;" +
    "var nodes=el.querySelectorAll('div,span,a,p');" +
    "for(var j=0;j<nodes.length;j++){" +
    "var t=(nodes[j].textContent||'').replace(/\\s+/g,'');" +
    "if(/^(流量套餐|领话费|领会员|领福利|送会员|送话费|话费券|优惠券|特惠套餐)>?$/.test(t)&&nodes[j].children.length<=2){" +
    "if(on){nodes[j].style.setProperty('display','none','important');}else{nodes[j].style.removeProperty('display');}" +
    "}" +
    "}" +
    "continue;" +
    "}" +
    "if(!on){setKeep(el,true);continue;}" +
    "if(txt.indexOf('我的设备')!==-1||txt.indexOf('换机享补贴')!==-1){setKeep(el,!opts.HideMyDevice);continue;}" +
    "if(txt.indexOf('享数码好物')!==-1||txt.indexOf('1元1GB')!==-1||txt.indexOf('积分兑好物')!==-1||(txt.indexOf('宽带办理')!==-1&&txt.indexOf('选靓号')!==-1)){setKeep(el,!opts.HideMyGrid);continue;}" +
    "if(txt.indexOf('到期积分')!==-1||txt.indexOf('可用积分')!==-1||txt.indexOf('积分当钱花')!==-1){setKeep(el,!opts.HideMyPoints);continue;}" +
    "if(txt.indexOf('我的钱包')!==-1||txt.indexOf('话费优惠')!==-1||txt.indexOf('话费立减')!==-1){setKeep(el,!opts.HideMyWallet);continue;}" +
    "setKeep(el,false);" +
    "}" +
    "if(!mounted&&sweep._allowFallback)ensureFallbackEntry(root);" +
    "}" +
    "var obs=new MutationObserver(sweep);" +
    "function boot(){sweep();obs.observe(document.documentElement,{childList:true,subtree:true});}" +
    "if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot);}else{boot();}" +
    "setTimeout(sweep,300);setTimeout(function(){sweep._allowFallback=true;sweep();},900);" +
    "})();</script>";

  const initialBannerStyle = OPTS.EnableAdClean
    ? '<style id="unicom-pure-banner-css">' + bannerCss + "</style>"
    : "";
  const style = '<style id="unicom-pure-base">' + baseCss + "</style>" + initialBannerStyle;
  return injectIntoHead(html, style + script + WELFARE_SCRIPT);
}

function cleanAccountListData(obj) {
  if (!isPlainObj(obj)) return false;
  let changed = false;
  if (isPlainObj(obj.adv) && isPlainObj(obj.adv.startup_adv)) {
    if (Array.isArray(obj.adv.startup_adv.advCntList) && obj.adv.startup_adv.advCntList.length > 0) {
      obj.adv.startup_adv.advCntList = [];
      changed = true;
    }
    if (obj.adv.startup_adv.qkActId) {
      obj.adv.startup_adv.qkActId = "";
      changed = true;
    }
  }
  return changed;
}

const SIGNIN_TAB_URL =
  "https://img.client.10010.com/SigininApp/index.html?cdncachetime=cdncachetime&channel=shouye&webViewNavIsHidden=webViewNavIsHidden#/";
const KEFU_MINI_URL =
  "https://edop_unicom?appid=edop_unicom_3652df63&publishType=2&path=index.html";

function cleanClientConfig(obj) {
  if (!isPlainObj(obj) || typeof obj.DTO !== "string") return false;
  const dto = safeParse(obj.DTO);
  if (!isPlainObj(dto)) return false;
  dto.tencentAdvertFlag = "0";
  dto.adMaxTime = "0";
  dto.homePopUpUrl = "";
  dto.dailyLotteryIsShow = "0";
  dto.woKouLingOpen = "0";
  dto.logupload = "0";
  dto.clientClickLogUpload = "0";
  dto.isOpenClickCount = "0";
  obj.DTO = JSON.stringify(dto);
  return true;
}

function cleanQueryIndexCfig(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  obj.cacheTime = "0";
  d.h5CDNCacheTime = 1;
  d.kaiPingShowFlag = "0";
  d.blackBarOpenFlag = false;
  d.blackBarUrl = "";
  d.badgeText = "";
  d.esimPadSwitchFlag = "0";
  d.esimIphoneTitle = "";
  d.esimIphoneJumpUrl = "";
  d.esimPadTitle = "";
  d.esimPadJumpUrl = "";
  d.satisfiedSwitch = "0";
  d.userGuidSwitch = "0";
  d.guidPageOpenFlag = false;
  d.signImg = "";
  d.signedImg = "";
  d.signDiffImg = "";
  d.signUrl = "";
  if (OPTS.HideNearbyTab) {
    d.indexHeadTabOpenFlag = false;
    if (isPlainObj(d.indexHeadTab)) {
      d.indexHeadTab.img = "";
      if (Array.isArray(d.indexHeadTab.tabCfgArray)) {
        d.indexHeadTab.tabCfgArray = d.indexHeadTab.tabCfgArray.filter(
          (t) => isPlainObj(t) && t.title === "首页"
        );
      }
    }
  }
  if (OPTS.HideHomeTabs) {
    d.indexSelectedTabOpenFlag = false;
    if (isPlainObj(d.indexSelectedTab)) {
      d.indexSelectedTab.tabCfgArray = [];
    }
  }
  if (OPTS.HideMyDevice) {
    d.myDeviceSwitchFlag = "0";
    d.myDeviceProgramUrls = "";
  }
  return true;
}

function cleanFuInter(obj) {
  if (!isPlainObj(obj)) return false;
  let changed = false;
  if (isPlainObj(obj["HomeFusion.backGroundQuery"])) {
    obj["HomeFusion.backGroundQuery"].result = [];
    changed = true;
  }
  if (isPlainObj(obj["HomeFusion.fuchuangAdv_A8"])) {
    obj["HomeFusion.fuchuangAdv_A8"].advCntList = [];
    changed = true;
  }
  if (isPlainObj(obj["HomeFusion.bottomLabel"])) {
    // 第 3 栏（商城）改为「签到」，第 4 栏（权益）改为「通通客服」（官方 edop_unicom_3652df63 小程序）
    obj["HomeFusion.bottomLabel"].bottomMallKey = {
      bottomStartTime: "2025-01-01 00:00:00",
      bottomEndTime: "2035-12-31 23:59:59",
      isLoad: "1",
      linkUrl: SIGNIN_TAB_URL,
      miniProgramUrl: "",
      pageType: "1",
      bottomPicInfoVo: [
        {
          arrangementType: "0",
          iconUrl: "https://img.client.10010.com/unicompure/tab_sign_unsel.png?v=2",
          indexType: "0",
          title: "签到",
          typeName: "点击前",
        },
        {
          arrangementType: "0",
          iconUrl: "https://img.client.10010.com/unicompure/tab_sign_sel.png?v=2",
          indexType: "1",
          title: "签到",
          typeName: "点击后",
        },
      ],
    };
    obj["HomeFusion.bottomLabel"].bottomWealthKey = {
      bottomStartTime: "2025-01-01 00:00:00",
      bottomEndTime: "2035-12-31 23:59:59",
      isLoad: "1",
      linkUrl: KEFU_MINI_URL,
      miniProgramUrl: KEFU_MINI_URL,
      pageType: "2",
      bottomPicInfoVo: [
        {
          arrangementType: "0",
          iconUrl: "https://img.client.10010.com/unicompure/tab_kefu_unsel.png?v=2",
          indexType: "0",
          title: "通通客服",
          typeName: "点击前",
        },
        {
          arrangementType: "0",
          iconUrl: "https://img.client.10010.com/unicompure/tab_kefu_sel.png?v=2",
          indexType: "1",
          title: "通通客服",
          typeName: "点击后",
        },
      ],
    };
    changed = true;
  }
  return changed;
}

function cleanNavHome(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.datas)) return false;
  if (Array.isArray(obj.datas.homeTopMenuItems) && obj.datas.homeTopMenuItems.length > 0) {
    // 去掉首页顶栏右上角的「通通/客服」与「签到」，保留搜索框内「扫一扫」
    const filtered = obj.datas.homeTopMenuItems.filter((item) => {
      if (!isPlainObj(item)) return false;
      const name = String(item.menuName || "").trim();
      return name !== "通通" && name !== "签到" && name !== "客服";
    });
    if (filtered.length !== obj.datas.homeTopMenuItems.length) {
      obj.datas.homeTopMenuItems = filtered;
      return true;
    }
  }
  return false;
}

function cleanNineQueryCfig(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  let changed = false;
  obj.cacheTime = "0";
  if (d.signImg || d.signedImg || d.signUrl || d.pageListItem) {
    d.signImg = "";
    d.signedImg = "";
    d.signUrl = "";
    d.pageListItem = null;
    changed = true;
  }
  if (isPlainObj(d.wifiVo)) {
    d.wifiVo.indexOpenFlag = false;
    d.wifiVo.indexIcon = "";
    d.wifiVo.indexLink = "";
    changed = true;
  }
  return changed;
}

function cleanHomePopUp() {
  return { status: "9999", msg: "弹窗返回空", data: null };
}

function cleanActivityPop() {
  return { code: "0201", desc: "弹窗总次数已达上限" };
}

function cleanTopAdGet(obj) {
  if (!isPlainObj(obj)) return false;
  if (Array.isArray(obj.data) && obj.data.length > 0) {
    obj.data = [];
    return true;
  }
  return false;
}

function cleanSearchScrollWord(obj) {
  if (!isPlainObj(obj)) return false;
  let changed = false;
  Object.keys(obj).forEach((k) => {
    if (Array.isArray(obj[k]) && obj[k].length > 0) {
      obj[k] = [];
      changed = true;
    }
  });
  return changed;
}

function cleanQuery517Active(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  d.carouselFlag = false;
  d.fallbackShowFlag = false;
  d.homeShowFlag = false;
  d.myShowFlag = false;
  d.searchShowFlag = false;
  d.central = [];
  d.top = [];
  return true;
}

function cleanExclusiveOffers(obj) {
  if (!isPlainObj(obj)) return false;
  obj.cacheTime = "0";
  obj.respCode = "9999";
  obj.respMessage = "";
  obj.data = null;
  return true;
}

function cleanQueryOMO(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  obj.cacheTime = "0";
  const d = obj.data;
  d.omoOpenFlag = "0";
  d.omoStarRateOpenFlag = false;
  d.useNewGoodsFlag = false;
  d.queryOMOHotRecommendDataFlag = false;
  d.deviceBlackShowFlag = false;
  d.listOMOInfo = [];
  return true;
}

function cleanIndexWaterfall(obj) {
  if (!isPlainObj(obj)) return false;
  obj.cacheTime = "0";
  obj.respCode = "9999";
  obj.respMessage = "";
  obj.data = null;
  return true;
}

function cleanServiceReminder(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  const isRealUsageNotice = d.messageType === "2" && Boolean(d.flowNum);
  if (OPTS.HideReminder || !isRealUsageNotice) {
    obj.data = null;
    return true;
  }
  return false;
}

function cleanSmartService(obj) {
  if (!isPlainObj(obj)) return false;
  if (isPlainObj(obj.data) && Object.keys(obj.data).length > 0) {
    obj.data = {};
    return true;
  }
  return false;
}

function cleanServiceMarketingBits(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  d.hiddenTop = true;
  d.hiddenBottom = true;
  d.topList = [];
  d.bottomList = [];
  return true;
}

function cleanMyUnicomDate(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  let changed = false;
  ["tagTitle", "tagLinkUrl", "tagMaterialId", "tagQkActId"].forEach((k) => {
    if (d[k]) {
      d[k] = "";
      changed = true;
    }
  });
  return changed;
}

function cleanMyNewUserInfo(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  let changed = false;
  if (isPlainObj(d.userInfoData) && d.userInfoData.trafficVo) {
    d.userInfoData.trafficVo = null;
    changed = true;
  }
  return changed;
}

function cleanPrecisionKeyAndActivity(obj) {
  if (!OPTS.HideMyGrid) return false;
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  if (Array.isArray(obj.data.goods) && obj.data.goods.length > 0) {
    obj.data.goods = [];
    return true;
  }
  return false;
}

function cleanMyPoints(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  d.goodsList = [];
  d.myPointsRedShowFlag = false;
  if (OPTS.HideMyPoints) {
    d.myPointsShowFlag = false;
  }
  return true;
}

function cleanAggregateFloorConfig(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  d.isCarousel = 0;
  d.aggregateFloorMore = null;
  if (isPlainObj(d.myOrder)) {
    d.myOrder.redDotSwitch = false;
    d.myOrder.cornerMarkData = {};
  }
  ["myPacks", "shoppingCart", "couponCollectionCenter", "browsingHistory"].forEach((k) => {
    if (isPlainObj(d[k])) {
      d[k].configFlag = false;
      d[k].dataFlag = false;
      d[k].redDotSwitch = false;
      d[k].cornerMarkData = {};
    }
  });
  return true;
}

function cleanMyDeviceInfo(obj) {
  if (!OPTS.HideMyDevice) return false;
  if (!isPlainObj(obj)) return false;
  obj.code = "9999";
  obj.data = null;
  return true;
}

function cleanMyColorfulRingtone(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  obj.data.showFlag = false;
  obj.data.goodsList = [];
  return true;
}

function cleanMyRecommend(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  obj.data.myRecommendShowFlag = false;
  obj.data.pageList = [];
  return true;
}

function cleanCopywritingAd(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  obj.data.pageList = [];
  return true;
}

function cleanMyWallet(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  d.redDataSize = 0;
  if (OPTS.HideMyWallet) {
    d.payShowFlag = false;
  } else if (isPlainObj(d.thirdPlace) && /借钱|贷款|金融/.test(d.thirdPlace.title || "")) {
    d.thirdPlace = null;
  }
  return true;
}

(function main() {
  const url = ($request && $request.url) || "";
  if (!url) return $done({});

  // 1. 内置「净化设置」保存/重置/清空账号接口（http-request）
  if (typeof $response === "undefined" || !$response) {
    if (/^https:\/\/img\.client\.10010\.com\/unicompure\/(save|reset|clear_sign|get|state)(\?|$)/.test(url)) {
      return handleSettingsRequest(url);
    }
    return $done({});
  }

  const body = $response.body || "";
  if (!body) return $done({});

  // 2. 「我的」页面 HTML（即使关闭净化总开关也保留「净化设置」入口，确保随时能重新开启）
  if (/^https:\/\/img\.client\.10010\.com\/myinfo12\/index\.html(\?|$)/.test(url)) {
    const out = cleanMyInfoHtml(body);
    if (out) {
      return $done({ headers: buildNoCacheHeaders($response.headers), body: out });
    }
    return $done({});
  }

  // 总开关关闭时放行其余全部响应
  if (!OPTS.EnableAdClean) return $done({});

  // 3. 首页精选 HTML
  if (/^https:\/\/img\.client\.10010\.com\/homejingxuan12\/index\.html(\?|$)/.test(url)) {
    const out = cleanHomeJingxuanHtml(body);
    if (out) {
      return $done({ headers: buildNoCacheHeaders($response.headers), body: out });
    }
    return $done({});
  }

  if (/\/mobileService\/activity\/homePopUpActivityNew\.htm(\?|$)/.test(url)) {
    return $done({ body: JSON.stringify(cleanHomePopUp()) });
  }
  if (/\/activityRecharge2026\/pop\/queryPopInfo(\?|$)/.test(url)) {
    return $done({ body: JSON.stringify(cleanActivityPop()) });
  }

  const obj = safeParse(body);
  if (!obj) return $done({});

  let modified = false;
  if (/\/mobileService\/customer\/accountListData\.htm(\?|$)/.test(url)) {
    modified = cleanAccountListData(obj);
  } else if (/\/mobileService\/customer\/getclientconfig\.htm(\?|$)/.test(url)) {
    modified = cleanClientConfig(obj);
  } else if (/\/clientIndex\/api\/v1\/index\/queryIndexCfig\//.test(url)) {
    modified = cleanQueryIndexCfig(obj);
  } else if (/\/clientIndex\/homefusion\/fuInter(\?|$)/.test(url)) {
    modified = cleanFuInter(obj);
  } else if (/\/clientIndex\/v1\/api\/navHome(\?|$)/.test(url)) {
    modified = cleanNavHome(obj);
  } else if (/\/mobileserviceNine\/api\/v1\/index\/queryCfig(\?|$)/.test(url)) {
    modified = cleanNineQueryCfig(obj);
  } else if (/\/getDataFromService\?.*methodType=topAdGet/.test(url)) {
    modified = cleanTopAdGet(obj);
  } else if (/\/search_service\/search\/searchScrollWord(\?|$)/.test(url)) {
    modified = cleanSearchScrollWord(obj);
  } else if (/\/clientIndex\/v1\/api\/query517Active(\?|$)/.test(url)) {
    modified = cleanQuery517Active(obj);
  } else if (/\/clientIndex\/api\/v1\/index\/queryIndexExclusiveOffers\//.test(url)) {
    modified = cleanExclusiveOffers(obj);
  } else if (/\/clientIndex\/api\/v1\/index\/queryOMO\//.test(url)) {
    modified = cleanQueryOMO(obj);
  } else if (/\/clientIndex\/api\/v1\/index\/queryIndexWaterfall\//.test(url)) {
    modified = cleanIndexWaterfall(obj);
  } else if (/\/clientIndex\/v1\/api\/serviceReminder(\?|$)/.test(url)) {
    modified = cleanServiceReminder(obj);
  } else if (/\/mobileserviceimportant\/customer\/querySmartServicekhd\.htm(\?|$)/.test(url)) {
    modified = cleanSmartService(obj);
  } else if (/\/mobileserviceNine\/api\/v1\/homeService\/getServiceHomeMarketingBits(\?|$)/.test(url)) {
    modified = cleanServiceMarketingBits(obj);
  } else if (/\/clientMyPage\/v1\/api\/getMyUnicomDate(\?|$)/.test(url)) {
    modified = cleanMyUnicomDate(obj);
  } else if (/\/clientMyPage\/v1\/api\/newUserInfo(\?|$)/.test(url)) {
    modified = cleanMyNewUserInfo(obj);
  } else if (/\/clientMyPage\/v1\/api\/precisionKeyAndActivity(\?|$)/.test(url)) {
    modified = cleanPrecisionKeyAndActivity(obj);
  } else if (/\/clientMyPage\/v1\/api\/myPoints(\?|$)/.test(url)) {
    modified = cleanMyPoints(obj);
  } else if (/\/clientMyPage\/v1\/api\/aggregateFloorConfig(\?|$)/.test(url)) {
    modified = cleanAggregateFloorConfig(obj);
  } else if (/\/clientMyPage\/v1\/api\/getDeviceInfo(\?|$)/.test(url)) {
    modified = cleanMyDeviceInfo(obj);
  } else if (/\/clientMyPage\/v1\/api\/myColorfulRingtone(\?|$)/.test(url)) {
    modified = cleanMyColorfulRingtone(obj);
  } else if (/\/clientMyPage\/v1\/api\/myRecommend(\?|$)/.test(url)) {
    modified = cleanMyRecommend(obj);
  } else if (/\/clientMyPage\/v1\/api\/copywritingAdvertisement(\?|$)/.test(url)) {
    modified = cleanCopywritingAd(obj);
  } else if (/\/clientMyPage\/v1\/api\/myWallet(\?|$)/.test(url)) {
    modified = cleanMyWallet(obj);
  }

  if (modified) {
    return $done({ body: JSON.stringify(obj) });
  }
  return $done({});
})();
