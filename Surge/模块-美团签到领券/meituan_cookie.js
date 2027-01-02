/* ============================================================
 * 美团 · 签到领券 —— 抓取脚本（Surge http-request）
 * 版本 v1.1.0
 *
 * 作用：美团 App / 内置 H5 的请求经过 Surge 时，把登录态和活动上下文
 *       原样存进本机 $persistentStore，供 meituan_sign.js 定时复用：
 *
 *  MT_COOKIE    每个域名的 Cookie（i.meituan.com / i.waimai.meituan.com /
 *               media.meituan.com / mall.meituan.com ...）与全局 token
 *  MT_SIGN_REQ  红包签到请求（i.meituan.com/evolve/signin/signpost/*）：
 *               URL + 请求头 + 请求体，定时任务原样重放
 *  MT_WAIMAI    天天神券上下文（token / wm_latitude / wm_longitude /
 *               parActivityId，来自 i.waimai.meituan.com/cfeplay/playcenter/*）
 *  MT_MALL      买菜币会话（mall.meituan.com/api/c/mallcoin/* 的 query + t 头）
 *  MT_FULISHE   福利社 / 惠省小程序上下文（media.meituan.com/fulishemini/*）
 *  MT_LEARNED   学习到的其它活动请求（POST，最多 16 条，定时任务可重放）
 *
 * 只读请求、不改写流量：结束时 $done({}) 原样放行。
 * 开关：Capture=0 关闭全部抓取；Learn=0 关闭「学习其它活动请求」。
 * ============================================================ */

var MT_KEY = {
  COOKIE: "MT_COOKIE",
  SIGN: "MT_SIGN_REQ",
  WAIMAI: "MT_WAIMAI",
  MALL: "MT_MALL",
  FULISHE: "MT_FULISHE",
  LEARNED: "MT_LEARNED"
};

var NOTIFY_TITLE = "美团 · 签到领券";

var SIGNPOST_RE = /^https:\/\/i\.meituan\.com\/evolve\/signin\/signpost\//;
var WAIMAI_RE = /^https:\/\/i\.waimai\.meituan\.com\/cfeplay\/playcenter\//;
var MALL_RE = /^https:\/\/mall\.meituan\.com\/api\/c\/mallcoin\//;
var FULISHE_RE = /^https:\/\/media\.meituan\.com\/fulishemini\//;
var LEARN_RE = /(sign|checkin|check_in|task|reward|lottery|draw|coupon|receive|grant|claim|prize|benefit|welfare|inflate|award|point|coin)/i;
var LEARN_SKIP_RE = /(comment|feedback|report|upload|evaluate|track|log\b)/i;
var MT_HOST_RE = /(^|\.)meituan\.com$/;

function readJSON(key) {
  try {
    var raw = $persistentStore.read(key);
    if (!raw) return null;
    var obj = JSON.parse(raw);
    return obj && typeof obj === "object" ? obj : null;
  } catch (e) {
    return null;
  }
}

function writeJSON(key, obj) {
  try {
    return !!$persistentStore.write(JSON.stringify(obj), key);
  } catch (e) {
    return false;
  }
}

function parseArgs(raw) {
  var out = {};
  if (!raw) return out;
  var parts = String(raw).split("&");
  for (var i = 0; i < parts.length; i++) {
    if (!parts[i]) continue;
    var idx = parts[i].indexOf("=");
    if (idx < 0) continue;
    var k = parts[i].slice(0, idx).trim().toLowerCase();
    var v = parts[i].slice(idx + 1).trim();
    out[k] = v;
  }
  return out;
}

function getHeader(headers, name) {
  if (!headers) return "";
  var want = String(name).toLowerCase();
  for (var k in headers) {
    if (Object.prototype.hasOwnProperty.call(headers, k) && String(k).toLowerCase() === want) {
      return headers[k] === undefined || headers[k] === null ? "" : String(headers[k]);
    }
  }
  return "";
}

function parseCookie(str) {
  var out = {};
  if (!str) return out;
  var parts = String(str).split(";");
  for (var i = 0; i < parts.length; i++) {
    var s = parts[i].trim();
    if (!s) continue;
    var idx = s.indexOf("=");
    if (idx <= 0) continue;
    out[s.slice(0, idx).trim()] = s.slice(idx + 1).trim();
  }
  return out;
}

function cookieToString(obj) {
  var arr = [];
  for (var k in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, k) && obj[k] !== undefined && obj[k] !== null && obj[k] !== "") {
      arr.push(k + "=" + obj[k]);
    }
  }
  return arr.join("; ");
}

function mergeCookie(oldStr, newStr) {
  var merged = parseCookie(oldStr);
  var fresh = parseCookie(newStr);
  for (var k in fresh) {
    if (Object.prototype.hasOwnProperty.call(fresh, k)) merged[k] = fresh[k];
  }
  return cookieToString(merged);
}

function hostOf(url) {
  var m = String(url || "").match(/^https?:\/\/([^\/?#:]+)/i);
  return m ? m[1].toLowerCase() : "";
}

function pathOf(url) {
  var m = String(url || "").match(/^https?:\/\/[^\/?#]+([^?#]*)/i);
  return m ? m[1] : "";
}

function queryOf(url) {
  var idx = String(url || "").indexOf("?");
  if (idx < 0) return "";
  var q = String(url).slice(idx + 1);
  var h = q.indexOf("#");
  if (h >= 0) q = q.slice(0, h);
  return q;
}

function parseForm(body) {
  var out = {};
  if (!body) return out;
  var parts = String(body).split("&");
  for (var i = 0; i < parts.length; i++) {
    if (!parts[i]) continue;
    var idx = parts[i].indexOf("=");
    if (idx < 0) continue;
    var k = parts[i].slice(0, idx);
    var v = parts[i].slice(idx + 1);
    try {
      out[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, " "));
    } catch (e) {
      out[k] = v;
    }
  }
  return out;
}

function hostKey(h) {
  h = String(h || "").toLowerCase();
  if (h === "i.meituan.com") return "i";
  if (h === "i.waimai.meituan.com") return "waimai";
  if (h === "media.meituan.com") return "media";
  if (h === "mall.meituan.com") return "mall";
  if (h === "market.waimai.meituan.com") return "market";
  if (h === "promotion.waimai.meituan.com") return "promotion";
  return h;
}

/* 可重放的请求头：去掉 hop-by-hop / 由 Surge 重新计算的字段 */
function filterReplayHeaders(headers) {
  var out = {};
  if (!headers) return out;
  var drop = {
    "content-length": 1,
    "content-encoding": 1,
    "transfer-encoding": 1,
    "connection": 1,
    "host": 1,
    ":authority": 1,
    ":path": 1,
    ":method": 1,
    ":scheme": 1
  };
  for (var k in headers) {
    if (!Object.prototype.hasOwnProperty.call(headers, k)) continue;
    var lk = String(k).toLowerCase();
    if (drop[lk]) continue;
    out[k] = headers[k];
  }
  return out;
}

(function () {
  var done = function (v) { try { $done(v || {}); } catch (e) {} };
  try {
    if (typeof $request === "undefined" || !$request || !$request.url) return done({});
    var args = parseArgs(typeof $argument !== "undefined" ? $argument : "");
    if (args.capture === "0" || args.capture === "false") return done({});

    var url = $request.url;
    var method = String($request.method || "GET").toUpperCase();
    var headers = $request.headers || {};
    var body = typeof $request.body === "string" ? $request.body : "";
    var host = hostOf(url);
    var cookieStr = getHeader(headers, "cookie");
    var ua = getHeader(headers, "user-agent");
    var now = Date.now();
    var notes = [];

    /* ---------- 1. Cookie 归档（按域名合并） ---------- */
    if (cookieStr) {
      var jar = readJSON(MT_KEY.COOKIE) || {};
      var hk = hostKey(host);
      var merged = mergeCookie(jar[hk] || "", cookieStr);
      var changed = false;
      if (merged && merged !== (jar[hk] || "")) {
        jar[hk] = merged;
        changed = true;
      }
      var ck = parseCookie(cookieStr);
      if (ck.token && ck.token !== jar.token) {
        jar.token = ck.token;
        changed = true;
        notes.push("登录 token");
      }
      if (ck.wm_logintoken && ck.wm_logintoken !== jar.wm_logintoken) {
        jar.wm_logintoken = ck.wm_logintoken;
        changed = true;
        notes.push("外卖登录态");
      }
      if (ua) jar.ua = ua;
      if (changed) {
        jar.ts = now;
        writeJSON(MT_KEY.COOKIE, jar);
      }
    }

    /* ---------- 2. 红包签到请求（原样保存，定时重放） ---------- */
    if (SIGNPOST_RE.test(url) && method === "POST") {
      var prevSign = readJSON(MT_KEY.SIGN);
      var signRec = {
        url: url,
        method: "POST",
        headers: filterReplayHeaders(headers),
        body: body,
        ts: now
      };
      if (!prevSign || prevSign.url !== signRec.url || prevSign.body !== signRec.body) {
        writeJSON(MT_KEY.SIGN, signRec);
        notes.push("红包签到请求");
      } else {
        prevSign.ts = now;
        prevSign.headers = signRec.headers;
        writeJSON(MT_KEY.SIGN, prevSign);
      }
    }

    /* ---------- 3. 天天神券上下文（i.waimai.meituan.com/cfeplay/playcenter/*） ---------- */
    if (WAIMAI_RE.test(url)) {
      var q = parseForm(queryOf(url));
      var form = method === "POST" ? parseForm(body) : {};
      var tok = form.token || q.token || "";
      if (!tok) {
        try { tok = parseCookie(cookieStr).token || ""; } catch (e2) { tok = ""; }
      }
      var lat = form.wm_latitude || q.wm_latitude || "";
      var lng = form.wm_longitude || q.wm_longitude || "";
      var act = form.parActivityId || q.parActivityId || "";
      var ctype = form.wm_ctype || q.wm_ctype || "";
      var prevW = readJSON(MT_KEY.WAIMAI) || {};
      if (tok && tok.length >= 8) {
        var nw = {
          token: tok,
          lat: lat || prevW.lat || "",
          lng: lng || prevW.lng || "",
          parActivityId: act || prevW.parActivityId || "",
          ctype: ctype || prevW.ctype || "",
          cookie: cookieStr || prevW.cookie || "",
          ua: ua || prevW.ua || "",
          ts: now
        };
        if (nw.token !== prevW.token || nw.lat !== prevW.lat || nw.lng !== prevW.lng || nw.parActivityId !== prevW.parActivityId) {
          writeJSON(MT_KEY.WAIMAI, nw);
          notes.push("天天神券上下文");
        }
      }
    }

    /* ---------- 4. 买菜币会话（mall.meituan.com/api/c/mallcoin/*） ---------- */
    if (MALL_RE.test(url)) {
      var qs = queryOf(url);
      var tHeader = getHeader(headers, "t");
      if (qs && /(^|&)userid=\d+/.test(qs) && tHeader) {
        var prevM = readJSON(MT_KEY.MALL) || {};
        var cleanQ = qs.replace(/(^|&)t=[^&]*/g, "").replace(/^&/, "");
        /* getUserInfo 的 query 最干净（只有页面基础参数）；其它接口 query 带 taskId 等，只在没抓到基础 query 时用 */
        var useQuery = /getUserInfo/.test(pathOf(url)) || !prevM.query ? cleanQ : prevM.query;
        var nm = {
          query: useQuery,
          t: tHeader,
          cookie: cookieStr || prevM.cookie || "",
          ua: ua || prevM.ua || "",
          referer: getHeader(headers, "referer") || prevM.referer || "https://mall.meituan.com/checkin/home.html",
          ts: now
        };
        if (nm.query !== prevM.query || nm.t !== prevM.t) {
          writeJSON(MT_KEY.MALL, nm);
          notes.push("买菜币会话");
        }
      }
    }

    /* ---------- 5. 福利社 / 惠省上下文（media.meituan.com/fulishemini/*） ---------- */
    if (FULISHE_RE.test(url)) {
      var prevF = readJSON(MT_KEY.FULISHE) || {};
      var nf = {};
      for (var fk in prevF) if (Object.prototype.hasOwnProperty.call(prevF, fk)) nf[fk] = prevF[fk];
      var payload = {};
      if (body) {
        try {
          payload = JSON.parse(body);
        } catch (e3) {
          payload = parseForm(body);
        }
      }
      var fieldMap = ["wm_logintoken", "open_id", "unionid", "userid", "wm_uuid", "expoId", "lch", "wm_appversion", "wm_dversion", "wm_dtype", "wm_dplatform", "wm_ctype", "finger_applets", "distributorChannel"];
      for (var i2 = 0; i2 < fieldMap.length; i2++) {
        var f1 = fieldMap[i2];
        if (payload && payload[f1] !== undefined && payload[f1] !== null && String(payload[f1]) !== "") {
          nf[f1] = String(payload[f1]);
        }
      }
      if (getHeader(headers, "token")) nf.token = getHeader(headers, "token");
      if (getHeader(headers, "openIdCipher")) nf.openIdCipher = getHeader(headers, "openIdCipher");
      if (getHeader(headers, "csecuserid")) nf.csecuserid = getHeader(headers, "csecuserid");
      if (getHeader(headers, "expoId")) nf.expoId = getHeader(headers, "expoId");
      if (getHeader(headers, "openId")) nf.openId = getHeader(headers, "openId");
      if (cookieStr) nf.cookie = cookieStr;
      if (ua) nf.ua = ua;
      var fChanged = false;
      for (var k2 in nf) {
        if (Object.prototype.hasOwnProperty.call(nf, k2) && nf[k2] !== prevF[k2] && k2 !== "ts") {
          fChanged = true;
          break;
        }
      }
      if (fChanged) {
        nf.ts = now;
        writeJSON(MT_KEY.FULISHE, nf);
        notes.push("福利社上下文");
      }
    }

    /* ---------- 6. 学习其它活动请求（POST，需 Learn 开启） ---------- */
    if (args.learn !== "0" && args.learn !== "false" && method === "POST" && body &&
        MT_HOST_RE.test(host) &&
        !SIGNPOST_RE.test(url) && !WAIMAI_RE.test(url) && !MALL_RE.test(url) && !FULISHE_RE.test(url) &&
        LEARN_RE.test(pathOf(url)) && !LEARN_SKIP_RE.test(pathOf(url))) {
      var list = readJSON(MT_KEY.LEARNED);
      if (!Array.isArray(list)) list = [];
      var lkey = host + pathOf(url);
      var hit = -1;
      for (var li = 0; li < list.length; li++) {
        if (list[li] && list[li].k === lkey) { hit = li; break; }
      }
      if (hit === -1 && list.length < 16) {
        list.push({
          k: lkey,
          url: url,
          method: "POST",
          headers: filterReplayHeaders(headers),
          body: body,
          ts: now
        });
        writeJSON(MT_KEY.LEARNED, list);
        notes.push("活动请求(" + lkey.slice(0, 40) + ")");
      } else if (hit !== -1) {
        if (list[hit].url !== url || list[hit].body !== body) {
          list[hit].url = url;
          list[hit].body = body;
          list[hit].headers = filterReplayHeaders(headers);
          list[hit].ts = now;
          writeJSON(MT_KEY.LEARNED, list);
        }
      }
    }

    if (notes.length > 0) {
      try { $notification.post(NOTIFY_TITLE, "抓取成功：" + notes.join("、"), ""); } catch (e4) {}
    }
    return done({});
  } catch (err) {
    console.log("[美团抓取] 异常：" + (err && err.message ? err.message : String(err)));
    return done({});
  }
})();
