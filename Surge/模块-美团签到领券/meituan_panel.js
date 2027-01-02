/* ============================================================
 * 美团 · 签到领券 —— 「福利中心」入口横幅 + 面板（Surge http-response + http-request）
 * 版本 v2.0.0
 *
 * 两个入口共用本文件：
 *  1) http-response（注入）：命中「我的」页 / H5 卡片（gundam 会员营销卡、cube 楼层、
 *     npay 支付设置页、买菜币任务中心）的 HTML 响应，在 </body> 前注入横幅 + 面板脚本：
 *     顶部红色横幅「🧧 美团福利 · 福利中心　…」→ 点开面板：
 *       今日情况 / 活动开关（5 组 17 个子开关，二级详情页）/ 领取记录 / 抓取状态 / 清空 / 反馈
 *  2) http-request（面板接口）：/__mtpanel/get → 读 $persistentStore 返回开关/状态/记录/抓取摘要
 *     /__mtpanel/save → 保存 MT_OPTS 开关；/__mtpanel/clear → 清空本机抓取与记录
 * ============================================================ */

(function () {
  var K_COOKIE = "MT_" + "COOKIE";
  var K_SIGN = "MT_SIGN_REQ";
  var K_WAIMAI = "MT_WAIMAI";
  var K_MALL = "MT_MALL";
  var K_FULISHE = "MT_FULISHE";
  var K_LEARNED = "MT_LEARNED";
  var K_STATE = "MT_STATE";
  var K_OPTS = "MT_OPTS";
  var K_RECORDS = "MT_RECORDS";

  var INJECT_RE = /^https:\/\/(npay\.meituan\.com\/resource\/|i\.meituan\.com\/awp\/hfe\/block\/index\.html|mall\.meituan\.com\/ssr\/mall-fe-c-ssr\/checkin\/index\.html|market\.waimai\.meituan\.com\/)/;
  var API_RE = /\/__mtpanel\/([a-z]+)(\?|$)/;

  var OPT_KEYS = ["EnableSign", "EnableShenquan", "EnableMall", "EnableFulishe", "EnableLearn", "SignReplay", "SC_SignBean", "SC_Prop", "SC_BrowseBean", "SC_Lottery", "MC_CheckIn", "MC_Share", "MC_Task", "MC_WeekGift", "MC_Coupon", "FS_SendCoupon", "LEARN_Replay"];

  function rd(k) {
    try {
      var raw = $persistentStore.read(k);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function wr(k, obj) {
    try { return !!$persistentStore.write(JSON.stringify(obj), k); } catch (e) { return false; }
  }

  function loadOpts() {
    var saved = rd(K_OPTS) || {};
    var out = {};
    for (var i = 0; i < OPT_KEYS.length; i++) {
      var k = OPT_KEYS[i];
      out[k] = Object.prototype.hasOwnProperty.call(saved, k) ? !!saved[k] : true;
    }
    return out;
  }

  function maskToken(t) {
    t = String(t || "");
    if (!t) return "无";
    if (t.length <= 10) return t.slice(0, 2) + "…" + t.slice(-2);
    return t.slice(0, 4) + "…" + t.slice(-4) + "（" + t.length + "位）";
  }

  function buildGetData() {
    var jar = rd(K_COOKIE) || {};
    var sign = rd(K_SIGN);
    var w = rd(K_WAIMAI);
    var m = rd(K_MALL);
    var f = rd(K_FULISHE);
    var learned = rd(K_LEARNED);
    var state = rd(K_STATE) || {};
    var records = rd(K_RECORDS);
    if (!Array.isArray(records)) records = [];
    var learnList = [];
    if (Array.isArray(learned)) {
      for (var i = 0; i < learned.length && i < 20; i++) {
        learnList.push({ k: String((learned[i] || {}).k || ""), ts: Number((learned[i] || {}).ts || 0) });
      }
    }
    return {
      ok: true,
      opts: loadOpts(),
      state: { time: state.time || "", results: Array.isArray(state.results) ? state.results : [] },
      records: records.slice(-60),
      caps: {
        token: maskToken(jar.token || jar.wm_logintoken || ""),
        sign: !!(sign && sign.url),
        waimai: !!(w && w.token),
        mall: !!(m && m.query),
        fulishe: !!(f && (f.wm_logintoken || f.token)),
        learned: Array.isArray(learned) ? learned.length : 0
      },
      learned: learnList,
      now: Date.now()
    };
  }

  function apiResp(obj) {
    return $done({
      response: {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-cache, no-store, must-revalidate",
          "Access-Control-Allow-Origin": "*"
        },
        body: JSON.stringify(obj)
      }
    });
  }

  function handleApi() {
    var url = ($request && $request.url) || "";
    var m = url.match(API_RE);
    var action = m ? m[1] : "";
    if (action === "get") return apiResp(buildGetData());
    if (action === "save") {
      var body = ($request && $request.body) || "";
      var incoming = null;
      try { incoming = JSON.parse(body); } catch (e) { incoming = null; }
      if (!incoming || typeof incoming !== "object") return apiResp({ ok: false, err: "无效参数" });
      var next = loadOpts();
      for (var i = 0; i < OPT_KEYS.length; i++) {
        var k = OPT_KEYS[i];
        if (Object.prototype.hasOwnProperty.call(incoming, k)) next[k] = !!incoming[k];
      }
      wr(K_OPTS, next);
      return apiResp({ ok: true, opts: next });
    }
    if (action === "clear") {
      var keys = [K_COOKIE, K_SIGN, K_WAIMAI, K_MALL, K_FULISHE, K_LEARNED, K_STATE, K_RECORDS];
      for (var j = 0; j < keys.length; j++) {
        try { $persistentStore.write("", keys[j]); } catch (e2) {}
      }
      return apiResp({ ok: true });
    }
    return apiResp({ ok: false, err: "unknown action" });
  }

  /* 面板注入：横幅 + 底部面板（数据全部走 /__mtpanel/*） */
  var CLIENT_JS = [
    "(function(){",
    "try{",
    "if(window.__mtPanelInjected)return;window.__mtPanelInjected=true;",
    "var SUM=\"__MT_SUM__\";",
    "var CSS='#mtp-banner{position:fixed;top:0;left:0;right:0;z-index:2147482000;display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:linear-gradient(90deg,#ff6a2b,#ff2e4d);color:#fff;font:600 12.5px/1.35 -apple-system,BlinkMacSystemFont,\"PingFang SC\",\"Helvetica Neue\",sans-serif;box-shadow:0 2px 10px rgba(255,60,60,.3);cursor:pointer;}'",
    "+'#mtp-banner .t{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}'",
    "+'#mtp-banner .g{flex:none;margin-left:8px;background:rgba(255,255,255,.25);border-radius:12px;padding:2px 10px;font-weight:700;}'",
    "+'#mtp-mask{position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(0,0,0,.55);z-index:2147482100;display:none;}'",
    "+'#mtp-mask.show{display:block;}'",
    "+'#mtp-sheet{position:absolute;left:0;right:0;bottom:0;top:5%;background:#f2f3f5;border-radius:16px 16px 0 0;display:flex;flex-direction:column;overflow:hidden;font:14px/1.5 -apple-system,BlinkMacSystemFont,\"PingFang SC\",sans-serif;color:#222;}'",
    "+'#mtp-sheet .hd{display:flex;align-items:center;justify-content:space-between;padding:13px 16px;background:#fff;border-bottom:1px solid #eee;flex:none;}'",
    "+'#mtp-sheet .hd .tt{font-size:17px;font-weight:600;}'",
    "+'#mtp-sheet .hd .x{border:0;background:#f2f3f5;color:#666;font-size:20px;line-height:28px;width:28px;height:28px;border-radius:50%;}'",
    "+'#mtp-sheet .bd{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px 12px 26px;}'",
    "+'#mtp-sheet .st{font-size:12px;color:#888;margin:12px 4px 6px;}'",
    "+'#mtp-sheet .cd{background:#fff;border-radius:12px;padding:2px 12px;margin-bottom:4px;}'",
    "+'#mtp-sheet .rw{padding:9px 0;border-bottom:1px solid #f3f3f3;font-size:13px;line-height:1.6;}'",
    "+'#mtp-sheet .rw:last-child{border-bottom:0;}'",
    "+'#mtp-sheet .nm{font-weight:600;font-size:14px;}'",
    "+'#mtp-sheet .ok{color:#2a9d3a;}'",
    "+'#mtp-sheet .no{color:#d33;}'",
    "+'#mtp-sheet .mut{color:#999;font-size:12px;}'",
    "+'#mtp-sheet .tip{color:#999;font-size:12px;line-height:1.6;padding:6px 2px 0;}'",
    "+'#mtp-sheet .go{color:#2b7bff;}'",
    "+'#mtp-sheet .arr{float:right;color:#bbb;}'",
    "+'#mtp-sheet .toast{position:fixed;left:50%;bottom:18%;transform:translateX(-50%);background:rgba(0,0,0,.75);color:#fff;padding:8px 14px;border-radius:8px;font-size:13px;z-index:2147482200;display:none;}'",
    "+'#mtp-sheet input[type=checkbox]{width:18px;height:18px;vertical-align:-3px;margin-right:6px;}'",
    "+'#mtp-sheet a{color:#2b7bff;text-decoration:none;}';",
    "var st=document.createElement('style');st.textContent=CSS;(document.head||document.documentElement).appendChild(st);",
    "function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;');}",
    "function fmtT(ts){var d=new Date(ts||0);function p(n){return n<10?'0'+n:''+n;}return p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());}",
    "var G=[['EnableSign','红包签到','🧧'],['EnableShenquan','天天神券','🎫'],['EnableMall','买菜币','🛒'],['EnableFulishe','福利社领券','🎟️'],['EnableLearn','学习重放','🧠']];",
    "var A={",
    "EnableSign:{t:'红包签到',desc:'美团 App「红包签到 / 我的 → 福利中心 → 领红包」的 evolve/signin/signpost 请求：抓一次包，每天定时用最新 Cookie 原样重放。',steps:['美团 App → 我的 → 福利中心 → 领红包 → 点一次「签到」（或 首页 → 红包签到）','抓取脚本保存 URL + 请求头 + 请求体（MT_SIGN_REQ）','每天定时重放，解析连签天数 / 奖励金 / 优惠券'],subs:[['SignReplay','重放签到请求','关闭后只检查不提交']]},",
    "EnableShenquan:{t:'天天神券',desc:'外卖天天神券 playcenter（i.waimai.meituan.com/cfeplay/playcenter/batchgrabred/*）：签到领豆、必中符、浏览 30 豆、限时抢红包。',steps:['drawPoints/v2 签到领豆（每天 7 次，间隔 ≥30 分钟，服务端判定）','doAction action=SiginInGetProp 每日签到领必中符','sendTaskRedBean portraitId=498 浏览神券领 30 豆','corepage → drawlottery → acceptRed 限时抢红包（活动时段才有 batchId）'],subs:[['SC_SignBean','签到领豆','drawPoints/v2 每日签到领豆'],['SC_Prop','签到必中符','doAction SiginInGetProp'],['SC_BrowseBean','浏览 30 豆','sendTaskRedBean portraitId=498'],['SC_Lottery','限时抢红包','corepage → drawlottery → acceptRed']]},",
    "EnableMall:{t:'买菜币',desc:'小象超市（美团买菜）买菜币任务中心（mall.meituan.com/api/c/mallcoin/checkIn/*）',steps:['getUserInfo 查买菜币余额','userCheckInNew 每日签到','getShareReward 分享奖励','queryTaskListInfoV2 → takeTask → taskEventComplete → takeTaskReward 浏览任务','getCheckInMainView → getWeekContinuousRewardNew 3/7 天连签礼包','couponList 可兑券（只读）'],subs:[['MC_CheckIn','每日签到','userCheckInNew'],['MC_Share','分享奖励','getShareReward'],['MC_Task','浏览任务','领任务 → 逛商品 → 领奖'],['MC_WeekGift','3/7 天礼包','getWeekContinuousRewardNew'],['MC_Coupon','可兑券检查','couponList（只读）']]},",
    "EnableFulishe:{t:'福利社领券',desc:'美团福利社 / 惠省领券（media.meituan.com/fulishemini/couponActivity/sendCouponWork）',steps:['打开 美团App/小程序 福利社·惠省 领一次券（抓 wm_logintoken）','POST sendCouponWork {token, aiScene:\"\", version:2}','code 200 领取成功 / 1014 今日已领 / 401 登录失效'],subs:[['FS_SendCoupon','发送领券请求','sendCouponWork']]},",
    "EnableLearn:{t:'学习重放',desc:'在 App 里手动点过的其它活动领取请求（POST）会被抓取脚本学习保存（最多 16 条），每天自动重放。已学到：会员每日神券 drawCoupon、神券膨胀 recall 等。',steps:['在 App 活动页 / 会员页手动点一次领取','抓取脚本按路径关键字（sign/task/reward/coupon/claim/draw…）存入 MT_LEARNED','每天定时逐条重放，成功 / 失败计数'],subs:[['LEARN_Replay','重放学习请求','关闭后只抓不放']]}",
    "};",
    "var DETAIL=null,D=null,OPTS={};",
    "function mk(b){return b?'<span class=\"ok\">已抓</span>':'<span class=\"no\">未抓</span>';}",
    "var bn=document.createElement('div');bn.id='mtp-banner';",
    "bn.innerHTML='<span class=\"t\">🧧 美团福利 · 福利中心　'+esc(SUM)+'</span><span class=\"g\">进入 ›</span>';",
    "(document.body||document.documentElement).appendChild(bn);",
    "var mkEl=document.createElement('div');mkEl.id='mtp-mask';",
    "mkEl.innerHTML='<div id=\"mtp-sheet\"><div class=\"hd\"><span class=\"tt\">美团 · 福利中心</span><button class=\"x\" type=\"button\">×</button></div><div class=\"bd\" id=\"mtp-bd\"><div class=\"mut\">加载中…</div></div></div>';",
    "(document.body||document.documentElement).appendChild(mkEl);",
    "var toastEl=document.createElement('div');toastEl.className='toast';toastEl.id='mtp-toast';(document.body||document.documentElement).appendChild(toastEl);",
    "function toast(t){toastEl.textContent=t;toastEl.style.display='block';clearTimeout(toastEl._tm);toastEl._tm=setTimeout(function(){toastEl.style.display='none';},1800);}",
    "function load(show){",
    "  fetch('/__mtpanel/get',{cache:'no-store'}).then(function(r){return r.json();}).then(function(d){",
    "    if(d&&d.ok){D=d;OPTS=d.opts||{};render();if(show)toast('已刷新');}",
    "    else{var bd=document.getElementById('mtp-bd');if(bd)bd.innerHTML='<div class=\"mut\">读取失败：靠 Surge 模块的「美团-面板接口」未生效（请确认模块已更新）</div>';}",
    "  }).catch(function(e){var bd=document.getElementById('mtp-bd');if(bd)bd.innerHTML='<div class=\"mut\">读取失败：'+esc(e&&e.message?e.message:e)+'</div>';});",
    "}",
    "function save(){fetch('/__mtpanel/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(OPTS)}).then(function(r){return r.json();}).then(function(d){if(d&&d.ok){OPTS=d.opts||OPTS;toast('已保存');}else{toast('保存失败');}}).catch(function(){toast('保存失败');});}",
    "function buildMain(){",
    "  var h='';",
    "  h+='<div class=\"tip\">本脚本按我的账号/地区等信息编写，不保证人人可用；以美团 App 内页面为准。数据只存在本机 Surge。</div>';",
    "  h+='<div class=\"st\">今日情况'+(D.state&&D.state.time?' · '+esc(D.state.time):'')+'</div><div class=\"cd\">';",
    "  var rs=(D.state&&D.state.results)||[];",
    "  if(rs.length){for(var i=0;i<rs.length;i++){var r=rs[i];h+='<div class=\"rw\"><span class=\"nm '+(r.ok?'ok':'no')+'\">'+(r.ok?'✓':'✗')+' '+esc(r.name)+'</span><br><span class=\"mut\">'+esc(r.text)+'</span></div>';}}",
    "  else h+='<div class=\"rw mut\">暂无结果（每天定时执行后显示）</div>';",
    "  h+='</div>';",
    "  h+='<div class=\"st\">活动开关（点进详情）</div><div class=\"cd\">';",
    "  for(var g=0;g<G.length;g++){var k=G[g][0];h+='<div class=\"rw\" data-detail=\"'+k+'\"><span class=\"nm\">'+esc(G[g][2]+' '+A[k].t)+'</span> <span class=\"mut\">'+(OPTS[k]?'已开启':'已关闭')+'</span><span class=\"arr\">›</span></div>';}",
    "  h+='</div>';",
    "  h+='<div class=\"st\">领取记录（最近 30 条）</div><div class=\"cd\">';",
    "  var recs=(D.records||[]).slice(-30).reverse();",
    "  if(recs.length){for(var j=0;j<recs.length;j++){h+='<div class=\"rw mut\">'+fmtT(recs[j].ts)+'　'+esc(recs[j].text)+'</div>';}}",
    "  else h+='<div class=\"rw mut\">暂无记录</div>';",
    "  h+='</div>';",
    "  var c=D.caps||{};",
    "  h+='<div class=\"st\">抓取状态</div><div class=\"cd\">';",
    "  h+='<div class=\"rw\">登录 token：<span class=\"mut\">'+esc(c.token||'无')+'</span></div>';",
    "  h+='<div class=\"rw\">红包签到请求：'+mk(c.sign)+'　天天神券：'+mk(c.waimai)+'</div>';",
    "  h+='<div class=\"rw\">买菜币：'+mk(c.mall)+'　福利社：'+mk(c.fulishe)+'</div>';",
    "  h+='<div class=\"rw\">学习请求：'+esc(c.learned)+' 条</div>';",
    "  h+='</div>';",
    "  h+='<div class=\"st\">其它</div><div class=\"cd\">';",
    "  h+='<div class=\"rw\"><span class=\"no\" id=\"mtp-clear\">清空本机抓取数据（换号/重抓用）</span></div>';",
    "  h+='<div class=\"rw\"><a id=\"mtp-feedback\" href=\"https://github.com/ly****yr/NetWork-Module/issues\">问题反馈（GitHub Issues）›</a></div>';",
    "  h+='</div>';",
    "  return h;",
    "}",
    "function buildDetail(){",
    "  var k=DETAIL,a=A[k];if(!a)return buildMain();",
    "  var h='<div class=\"rw\"><span class=\"go\" id=\"mtp-back\">‹ 返回活动列表</span></div>';",
    "  h+='<div class=\"st\">'+esc(a.t)+'</div>';",
    "  h+='<div class=\"cd\"><div class=\"rw\"><div class=\"mut\" style=\"color:#666;font-size:12.5px\">'+esc(a.desc)+'</div></div>';",
    "  h+='<div class=\"rw\"><b>接口 / 步骤</b><br><span class=\"mut\">'+a.steps.map(function(s,i){return (i+1)+'. '+esc(s);}).join('<br>')+'</span></div>';",
    "  h+='<div class=\"rw\"><label><input type=\"checkbox\" data-k=\"'+k+'\"'+(OPTS[k]?' checked':'')+'> <b>总开关</b>（'+esc(a.t)+'）</label></div>';",
    "  for(var i=0;i<a.subs.length;i++){var sk=a.subs[i][0];h+='<div class=\"rw\"><label><input type=\"checkbox\" data-k=\"'+sk+'\"'+(OPTS[sk]?' checked':'')+'> '+esc(a.subs[i][1])+' <span class=\"mut\">'+esc(a.subs[i][2])+'</span></label></div>';}",
    "  h+='</div>';",
    "  var found='';var rs=(D.state&&D.state.results)||[];",
    "  for(var z=0;z<rs.length;z++){if(rs[z].name===a.t){found=rs[z];break;}}",
    "  h+='<div class=\"st\">今日结果</div><div class=\"cd\"><div class=\"rw\">'+(found?(found.ok?'<span class=\"ok\">✓</span> ':'<span class=\"no\">✗</span> ')+esc(found.text):'<span class=\"mut\">暂无</span>')+'</div></div>';",
    "  return h;",
    "}",
    "function render(){var bd=document.getElementById('mtp-bd');if(!bd)return;bd.innerHTML=DETAIL?buildDetail():buildMain();}",
    "bn.addEventListener('click',function(){mkEl.classList.add('show');load(false);});",
    "mkEl.addEventListener('click',function(ev){var tg=ev.target;if(tg===mkEl){mkEl.classList.remove('show');return;}",
    "  while(tg&&tg!==mkEl){",
    "    if(tg.id==='mtp-back'){DETAIL=null;render();return;}",
    "    if(tg.id==='mtp-feedback'){try{location.href='https://github.com/ly****yr/NetWork-Module/issues';}catch(e){}return;}",
    "    if(tg.id==='mtp-clear'){if(!tg._armed){tg._armed=true;tg.textContent='再点一次确认清空';setTimeout(function(){tg._armed=false;tg.textContent='清空本机抓取数据（换号/重抓用）';},3000);return;}fetch('/__mtpanel/clear',{method:'POST'}).then(function(r){return r.json();}).then(function(d){if(d&&d.ok){toast('已清空');load(false);}else{toast('清空失败');}}).catch(function(){toast('清空失败');});return;}",
    "    if(tg.getAttribute&&tg.getAttribute('data-detail')){DETAIL=tg.getAttribute('data-detail');render();return;}",
    "    tg=tg.parentNode;",
    "  }",
    "});",
    "mkEl.addEventListener('change',function(ev){var tg=ev.target;if(!tg||!tg.getAttribute)return;var k=tg.getAttribute('data-k');if(k){OPTS[k]=!!tg.checked;save();if(!DETAIL){render();}}});",
    "mkEl.addEventListener('click',function(ev){if(ev.target&&ev.target.className==='x')mkEl.classList.remove('show');});",
    "}catch(e){}",
    "})();"
  ].join("\n");

  function jsStr(s) {
    return JSON.stringify(String(s == null ? "" : s)).replace(/</g, "\\u003c");
  }

  function buildSnippet(summary) {
    var client = CLIENT_JS.replace('"__MT_SUM__"', jsStr(summary));
    return "<script>" + client + "</script>";
  }

  function summarize() {
    var state = rd(K_STATE) || {};
    var rs = Array.isArray(state.results) ? state.results : [];
    if (rs.length) {
      var a = [];
      for (var i = 0; i < rs.length; i++) a.push(String(rs[i].name || "") + (rs[i].ok ? "✓" : "✗"));
      return a.join(" · ");
    }
    return "今日尚未运行";
  }

  try {
    if (typeof $request !== "undefined" && $request && $request.url && API_RE.test($request.url)) {
      return handleApi();
    }
    if (typeof $response === "undefined" || !$response) return $done({});
    var url = ($request && $request.url) || "";
    if (!INJECT_RE.test(url)) return $done({});
    var headers = $response.headers || {};
    var ct = "";
    for (var k in headers) {
      if (Object.prototype.hasOwnProperty.call(headers, k) && String(k).toLowerCase() === "content-type") {
        ct = String(headers[k] || "");
        break;
      }
    }
    if (ct && ct.toLowerCase().indexOf("html") < 0) return $done({});
    var body = $response.body;
    if (typeof body !== "string" || body.indexOf("<") < 0) return $done({});
    if (body.indexOf("__mtPanelInjected") >= 0) return $done({});
    var snippet = buildSnippet(summarize());
    var idx = body.lastIndexOf("</body>");
    if (idx >= 0) body = body.slice(0, idx) + snippet + body.slice(idx);
    else body = body + snippet;
    return $done({ body: body });
  } catch (e) {
    return $done({});
  }
})();
