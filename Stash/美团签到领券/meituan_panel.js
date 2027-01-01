/* ============================================================
 * 美团 · 签到领券 —— 「我的」页 H5 卡片入口横幅 + 面板（Surge http-response）
 * 版本 v1.0.1
 *
 * 背景：美团 App 的「我的」tab 本身是 MSC 小程序容器（imeituan://www.meituan.com/msc
 *       ?appId=ef65c96fc1f046a9&targetPath=/pages/main-profile/index，本地包渲染，非 H5），
 *       改不了 HTML。但「我的」页里有 H5 卡片楼层（cube）：cube_id=49415 → npay 的
 *       「支付设置」H5（npay.meituan.com/resource/pay-settings/index.html?scene=mt_mine），
 *       其他 H5 楼层走 i.meituan.com/awp/hfe/block/index.html?cube_h=...&cube_i=...，
 *       买菜币任务中心是 mall.meituan.com 的 SSR HTML。
 *       本脚本往这些 HTML 响应里注入一条红色横幅「美团福利 · 签到领券」，点开是面板：
 *       上次定时任务逐项结果 + 抓取状态（全部数据本地读取 $persistentStore，不外传）。
 *
 * 只改自己的命中页面：Content-Type 必须是 html，其它原样 $done({})。
 * ============================================================ */

(function () {
  var K_COOKIE = "MT_COOKIE";
  var K_SIGN = "MT_SIGN_REQ";
  var K_WAIMAI = "MT_WAIMAI";
  var K_MALL = "MT_MALL";
  var K_FULISHE = "MT_FULISHE";
  var K_LEARNED = "MT_LEARNED";
  var K_STATE = "MT_STATE";

  var INJECT_RE = /^https:\/\/(npay\.meituan\.com\/resource\/|i\.meituan\.com\/awp\/hfe\/block\/index\.html|mall\.meituan\.com\/ssr\/mall-fe-c-ssr\/checkin\/index\.html|market\.waimai\.meituan\.com\/)/;

  function rd(k) {
    try {
      var raw = $persistentStore.read(k);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function maskToken(t) {
    t = String(t || "");
    if (!t) return "无";
    if (t.length <= 10) return t.slice(0, 2) + "…" + t.slice(-2);
    return t.slice(0, 4) + "…" + t.slice(-4);
  }

  function buildData() {
    var state = rd(K_STATE) || {};
    var jar = rd(K_COOKIE) || {};
    var sign = rd(K_SIGN);
    var w = rd(K_WAIMAI);
    var m = rd(K_MALL);
    var f = rd(K_FULISHE);
    var learned = rd(K_LEARNED);
    var results = Array.isArray(state.results) ? state.results : [];
    var short = [];
    for (var i = 0; i < results.length; i++) {
      var r = results[i] || {};
      short.push({ n: String(r.name || ""), ok: !!r.ok, t: String(r.text || "") });
    }
    return {
      time: state.time || "",
      results: short,
      caps: {
        token: maskToken(jar.token || jar.wm_logintoken || ""),
        sign: !!(sign && sign.url),
        waimai: !!(w && w.token),
        mall: !!(m && m.query),
        fulishe: !!(f && (f.wm_logintoken || f.token)),
        learned: Array.isArray(learned) ? learned.length : 0
      }
    };
  }

  function buildSnippet(data) {
    var json = JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
    return "<script>(function(){try{if(window.__mtPanelInjected)return;window.__mtPanelInjected=true;var D=" + json + ";" +
      "var css='#mtp-banner{position:fixed;top:0;left:0;right:0;z-index:2147482000;display:flex;align-items:center;justify-content:space-between;padding:9px 12px;background:linear-gradient(90deg,#ff6a2b,#ff2e4d);color:#fff;font:600 13px/1.35 -apple-system,BlinkMacSystemFont,\"PingFang SC\",\"Helvetica Neue\",sans-serif;box-shadow:0 2px 10px rgba(255,60,60,.3);cursor:pointer;}'+" +
      "'#mtp-banner .t{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}'+" +
      "'#mtp-banner .g{flex:none;margin-left:8px;background:rgba(255,255,255,.25);border-radius:12px;padding:3px 10px;font-weight:700;}'+" +
      "'#mtp-mask{position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(0,0,0,.55);z-index:2147482100;display:none;}'+" +
      "'#mtp-mask.show{display:block;}'+" +
      "'#mtp-sheet{position:absolute;left:0;right:0;bottom:0;max-height:82vh;background:#f4f5f7;border-radius:16px 16px 0 0;display:flex;flex-direction:column;overflow:hidden;font:14px/1.5 -apple-system,BlinkMacSystemFont,\"PingFang SC\",sans-serif;color:#222;}'+" +
      "'#mtp-sheet .hd{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;background:#fff;border-bottom:1px solid #eee;flex:none;}'+" +
      "'#mtp-sheet .hd .tt{font-size:17px;font-weight:600;}'+" +
      "'#mtp-sheet .hd .x{border:0;background:#f2f3f5;color:#666;font-size:20px;line-height:28px;width:28px;height:28px;border-radius:50%;}'+" +
      "'#mtp-sheet .bd{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 12px 24px;}'+" +
      "'#mtp-sheet .st{font-size:12px;color:#888;margin:10px 4px 6px;}'+" +
      "'#mtp-sheet .cd{background:#fff;border-radius:12px;padding:4px 12px;margin-bottom:6px;}'+" +
      "'#mtp-sheet .rw{padding:8px 0;border-bottom:1px solid #f3f3f3;font-size:13px;line-height:1.6;}'+" +
      "'#mtp-sheet .rw:last-child{border-bottom:0;}'+" +
      "'#mtp-sheet .nm{font-weight:600;}'+" +
      "'#mtp-sheet .ok{color:#2a9d3a;}'+" +
      "'#mtp-sheet .no{color:#d33;}'+" +
      "'#mtp-sheet .mut{color:#999;font-size:12px;}'+" +
      "'#mtp-sheet .tip{color:#999;font-size:12px;line-height:1.6;padding:4px 2px 0;}'+" +
      "'#mtp-sheet .ft{flex:none;padding:10px 12px 18px;background:#fff;border-top:1px solid #eee;display:flex;gap:10px;}'+" +
      "'#mtp-sheet .ft button{flex:1;border:0;border-radius:10px;padding:11px 0;font-size:15px;font-weight:600;}'+" +
      "'#mtp-sheet .ft .rf{background:#f2f3f5;color:#333;}'+" +
      "'#mtp-sheet .ft .cl{background:#ff2e4d;color:#fff;}';" +
      "var st=document.createElement('style');st.textContent=css;(document.head||document.documentElement).appendChild(st);" +
      "function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;');}" +
      "function sum(){if(!D.results||!D.results.length)return '今日尚未运行';var a=[];for(var i=0;i<D.results.length;i++)a.push(D.results[i].n+(D.results[i].ok?'✓':'✗'));return a.join(' · ');}" +
      "var bn=document.createElement('div');bn.id='mtp-banner';" +
      "bn.innerHTML='<span class=\"t\">🧧 美团福利 · 签到领券　'+esc(sum())+'</span><span class=\"g\">进入 ›</span>';" +
      "(document.body||document.documentElement).appendChild(bn);" +
      "var mk=document.createElement('div');mk.id='mtp-mask';" +
      "mk.innerHTML='<div id=\"mtp-sheet\"><div class=\"hd\"><span class=\"tt\">美团 · 签到领券</span><button class=\"x\" type=\"button\">×</button></div><div class=\"bd\" id=\"mtp-bd\"></div><div class=\"ft\"><button class=\"rf\" type=\"button\">刷新</button><button class=\"cl\" type=\"button\">关闭</button></div></div>';" +
      "(document.body||document.documentElement).appendChild(mk);" +
      "function render(){var h='';h+='<div class=\"tip\">按我的账号/地区编写，不保证人人可用；以美团 App 内实际页面为准。数据只存在本机 Surge。</div>';" +
      "h+='<div class=\"st\">上次运行'+(D.time?'（'+esc(D.time)+'）':'')+'</div><div class=\"cd\">';" +
      "if(D.results&&D.results.length){for(var i=0;i<D.results.length;i++){var r=D.results[i];h+='<div class=\"rw\"><span class=\"nm\">'+(r.ok?'<span class=\"ok\">✓</span> ':'<span class=\"no\">✗</span> ')+esc(r.n)+'</span><br><span class=\"mut\">'+esc(r.t)+'</span></div>';}}else{h+='<div class=\"rw mut\">暂无结果（每天定时执行后显示）</div>';}" +
      "h+='</div><div class=\"st\">已抓取</div><div class=\"cd\">';" +
      "h+='<div class=\"rw\">登录 token：'+esc(D.caps.token)+'</div>';" +
      "h+='<div class=\"rw\">红包签到请求：'+(D.caps.sign?'<span class=\"ok\">已抓</span>':'<span class=\"no\">未抓</span>')+'　天天神券：'+(D.caps.waimai?'<span class=\"ok\">已抓</span>':'<span class=\"no\">未抓</span>')+'</div>';" +
      "h+='<div class=\"rw\">买菜币：'+(D.caps.mall?'<span class=\"ok\">已抓</span>':'<span class=\"no\">未抓</span>')+'　福利社：'+(D.caps.fulishe?'<span class=\"ok\">已抓</span>':'<span class=\"no\">未抓</span>')+'　学习：'+esc(D.caps.learned)+' 条</div>';" +
      "h+='</div>';" +
      "var bd=document.getElementById('mtp-bd');if(bd)bd.innerHTML=h;}" +
      "render();" +
      "bn.addEventListener('click',function(){mk.classList.add('show');render();});" +
      "mk.addEventListener('click',function(ev){if(ev.target===mk)mk.classList.remove('show');});" +
      "mk.querySelector('.x').addEventListener('click',function(){mk.classList.remove('show');});" +
      "mk.querySelector('.cl').addEventListener('click',function(){mk.classList.remove('show');});" +
      "mk.querySelector('.rf').addEventListener('click',function(){try{location.reload();}catch(e){}});" +
      "}catch(e){}})();</script>";
  }

  try {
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
    var snippet = buildSnippet(buildData());
    var idx = body.lastIndexOf("</body>");
    if (idx >= 0) body = body.slice(0, idx) + snippet + body.slice(idx);
    else body = body + snippet;
    return $done({ body: body });
  } catch (e) {
    return $done({});
  }
})();
