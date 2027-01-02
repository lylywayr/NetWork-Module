/* ============================================================
 * 美团 · 签到领券 —— 定时任务脚本（Surge cron / generic）
 * 版本 v2.0.0
 *
 * 任务（Tasks=all 或逗号列表）：
 *   sign      红包签到：重放抓到的 i.meituan.com/evolve/signin/signpost/* 请求
 *   shenquan  天天神券（i.waimai.meituan.com/cfeplay/playcenter/batchgrabred/*）：
 *             drawPoints/v2 签到领豆、doAction 必中符、sendTaskRedBean 30 豆、
 *             corepage → drawlottery → acceptRed 限时抢红包
 *   mall      买菜币（mall.meituan.com/api/c/mallcoin/*）：
 *             userCheckInNew 签到、getShareReward 分享、queryTaskListInfoV2 → takeTask →
 *             taskEventComplete → takeTaskReward 任务、getWeekContinuousRewardNew 3/7 天礼包、couponList
 *   fulishe   福利社/惠省领券：media.meituan.com/fulishemini/couponActivity/sendCouponWork
 *   learn     重放「学习」到的其它活动请求（会员每日神券 drawCoupon / 神券膨胀 recall 等，MT_LEARNED）
 *
 * 开关：MT_OPTS（App 内「福利中心」面板可改，优先于模块参数）；子开关见 DEFAULT_OPTS。
 * 记录：MT_RECORDS（领取记录，面板展示）、MT_STATE（最近运行结果 + 10 次 history）。
 * 参数：Tasks（all/sign,shenquan,mall,fulishe,learn）、Status=1（体检）、Clear=1（清空）
 * ============================================================ */

var MT_KEY = {
  COOKIE: "MT_" + "COOKIE",
  SIGN: "MT_SIGN_REQ",
  WAIMAI: "MT_WAIMAI",
  MALL: "MT_MALL",
  FULISHE: "MT_FULISHE",
  LEARNED: "MT_LEARNED",
  STATE: "MT_STATE",
  OPTS: "MT_OPTS",
  RECORDS: "MT_RECORDS"
};

var NOTIFY_TITLE = "美团 · 签到领券";
var DEFAULT_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MeituanGroup/13.1.202";
var DEFAULT_PAR_ACTIVITY_ID = "Gh1tkq-wvFU2xEP_ZPzHPQ";

/* ---------------- 通用工具 ---------------- */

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

function safeJSON(text) {
  try {
    return JSON.parse(text);
  } catch (e) {
    return null;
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
    out[parts[i].slice(0, idx).trim().toLowerCase()] = parts[i].slice(idx + 1).trim();
  }
  return out;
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

function pad2(n) { return n < 10 ? "0" + n : "" + n; }

function bjTimeText(ms) {
  var d = new Date((ms || Date.now()) + 8 * 3600 * 1000);
  return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate()) + " " + pad2(d.getUTCHours()) + ":" + pad2(d.getUTCMinutes());
}

function maskToken(t) {
  t = String(t || "");
  if (!t) return "无";
  if (t.length <= 10) return t.slice(0, 2) + "…" + t.slice(-2);
  return t.slice(0, 4) + "…" + t.slice(-4) + "（" + t.length + "位）";
}

function httpCall(method, url, headers, body) {
  return new Promise(function (resolve) {
    var opt = { url: url, headers: headers || {}, timeout: 25 };
    if (body !== undefined && body !== null) opt.body = body;
    var fn = method === "POST" ? $httpClient.post : $httpClient.get;
    try {
      fn(opt, function (err, resp, data) {
        if (err) return resolve({ ok: false, status: 0, err: String(err), headers: {}, body: "" });
        resolve({
          ok: true,
          status: (resp && (resp.status || resp.statusCode)) || 0,
          headers: (resp && resp.headers) || {},
          body: data === undefined || data === null ? "" : String(data)
        });
      });
    } catch (e) {
      resolve({ ok: false, status: 0, err: String(e), headers: {}, body: "" });
    }
  });
}

function encodeForm(obj) {
  var arr = [];
  for (var k in obj) {
    if (!Object.prototype.hasOwnProperty.call(obj, k)) continue;
    if (obj[k] === undefined || obj[k] === null) continue;
    arr.push(encodeURIComponent(k) + "=" + encodeURIComponent(String(obj[k])));
  }
  return arr.join("&");
}

function stripHeaderCase(headers, name) {
  var want = String(name).toLowerCase();
  for (var k in headers) {
    if (Object.prototype.hasOwnProperty.call(headers, k) && String(k).toLowerCase() === want) {
      delete headers[k];
    }
  }
}

function copyHeaders(src) {
  var out = {};
  if (!src) return out;
  for (var k in src) {
    if (Object.prototype.hasOwnProperty.call(src, k)) out[k] = src[k];
  }
  return out;
}

/* ---------------- 开关 MT_OPTS（App 内「福利中心」面板可改） ---------------- */

var DEFAULT_OPTS = {
  EnableSign: true,
  EnableShenquan: true,
  EnableMall: true,
  EnableFulishe: true,
  EnableLearn: true,
  SignReplay: true,
  SC_SignBean: true,
  SC_Prop: true,
  SC_BrowseBean: true,
  SC_Lottery: true,
  MC_CheckIn: true,
  MC_Share: true,
  MC_Task: true,
  MC_WeekGift: true,
  MC_Coupon: true,
  FS_SendCoupon: true,
  LEARN_Replay: true
};

function loadOpts() {
  var saved = readJSON(MT_KEY.OPTS) || {};
  var out = {};
  for (var k in DEFAULT_OPTS) {
    if (Object.prototype.hasOwnProperty.call(DEFAULT_OPTS, k)) {
      out[k] = Object.prototype.hasOwnProperty.call(saved, k) ? !!saved[k] : DEFAULT_OPTS[k];
    }
  }
  return out;
}

/* ---------------- 领取记录 MT_RECORDS ---------------- */

function loadRecords() {
  var list = readJSON(MT_KEY.RECORDS);
  return Array.isArray(list) ? list : [];
}

function addRecords(texts) {
  if (!texts || !texts.length) return;
  var list = loadRecords();
  var now = Date.now();
  for (var i = 0; i < texts.length; i++) {
    var t = String(texts[i] || "").trim();
    if (!t) continue;
    list.push({ ts: now, text: t });
  }
  if (list.length > 120) list = list.slice(list.length - 120);
  writeJSON(MT_KEY.RECORDS, list);
}

/* ---------------- 1. 红包签到（evolve signpost 重放） ---------------- */

async function taskSign(opts) {
  if (!opts.SignReplay) return { name: "红包签到", ok: false, text: "已关闭（SignReplay）" };
  var cap = readJSON(MT_KEY.SIGN);
  if (!cap || !cap.url) {
    return {
      name: "红包签到",
      ok: false,
      text: "未抓到签到请求（打开 美团App → 我的 → 福利中心 → 领红包 → 签到 一次，或 首页 → 红包签到）"
    };
  }
  var headers = copyHeaders(cap.headers);
  stripHeaderCase(headers, "cookie");
  stripHeaderCase(headers, "content-length");
  var jar = readJSON(MT_KEY.COOKIE) || {};
  if (jar.i) headers["Cookie"] = jar.i;
  else if (cap.headers) {
    for (var k in cap.headers) {
      if (Object.prototype.hasOwnProperty.call(cap.headers, k) && String(k).toLowerCase() === "cookie") {
        headers["Cookie"] = cap.headers[k];
        break;
      }
    }
  }
  var res = await httpCall(cap.method || "POST", cap.url, headers, cap.body || "");
  if (!res.ok) return { name: "红包签到", ok: false, text: "网络失败：" + (res.err || "unknown") };
  var j = safeJSON(res.body);
  if (!j) return { name: "红包签到", ok: false, text: "HTTP " + res.status + " 返回非 JSON：" + res.body.slice(0, 80) };
  if (j.code === 0) {
    var d = j.data;
    if (Array.isArray(d)) d = d[0] || {};
    if (!d || typeof d !== "object") d = {};
    var parts = [];
    if (d.circleSignTimes !== undefined) parts.push("连签 " + d.circleSignTimes + " 天");
    var awards = d.signInAwardRecords;
    if (Array.isArray(awards)) {
      for (var i = 0; i < awards.length; i++) {
        var r = awards[i] || {};
        var info = safeJSON(r.info) || {};
        if (info.type === "cash") {
          parts.push("奖励金 " + (Number(info.amount || 0) / 100).toFixed(2) + " 元");
        } else if (info.type === "coupon") {
          parts.push("券 " + (info.name || "优惠券") + " " + (info.amount !== undefined ? info.amount + "元" : "") + (info.condition ? "(" + info.condition + ")" : ""));
        } else if (info.name || info.amount !== undefined) {
          parts.push(String(info.name || "") + (info.amount !== undefined ? " " + info.amount : ""));
        }
      }
    }
    addRecords(["红包签到：" + (parts.length ? parts.join("，") : "成功")]);
    return { name: "红包签到", ok: true, text: "成功" + (parts.length ? "，" + parts.join("，") : "") };
  }
  if (j.code === 2002) return { name: "红包签到", ok: true, text: "今日已签（" + (j.msg || "重复签到") + "）" };
  if (j.code === 100) return { name: "红包签到", ok: false, text: "登录失效（code 100）：重新打开美团 App 进一次福利中心/红包签到页自动更新" };
  return { name: "红包签到", ok: false, text: "失败 code=" + j.code + " " + (j.msg || "") };
}

/* ---------------- 2. 天天神券（i.waimai.meituan.com playcenter） ---------------- */

async function taskShenquan(opts) {
  var w = readJSON(MT_KEY.WAIMAI) || {};
  var jar = readJSON(MT_KEY.COOKIE) || {};
  var token = w.token || "";
  if (!token && jar.waimai) token = parseCookie(jar.waimai).token || "";
  if (!token) {
    return { name: "天天神券", ok: false, text: "未抓到 token（打开 美团App → 外卖 → 天天神券 页一次）" };
  }
  var lat = w.lat || "";
  var lng = w.lng || "";
  var act = w.parActivityId || DEFAULT_PAR_ACTIVITY_ID;
  var base = "https://i.waimai.meituan.com/cfeplay/playcenter/batchgrabred/";
  var headers = {
    "User-Agent": w.ua || "MeituanGroup/11.9.208",
    "x-requested-with": "XMLHttpRequest",
    "content-type": "application/x-www-form-urlencoded"
  };
  if (w.cookie) headers["Cookie"] = w.cookie;

  async function post(path, fields) {
    var res = await httpCall("POST", base + path, headers, encodeForm(fields));
    if (!res.ok) return { err: res.err || "网络失败" };
    var j = safeJSON(res.body);
    if (!j) return { err: "非 JSON (HTTP " + res.status + ")" };
    return j;
  }

  var notes = [];
  var hasOk = false;
  var needLogin = false;
  var records = [];

  /* 2.1 签到领豆（每天最多 7 次，间隔 ≥30 分钟，服务端判定） */
  if (opts.SC_SignBean) {
    try {
      var j1 = await post("drawPoints/v2", { token: token });
      if (j1 && !j1.err) {
        if (j1.code === 0) { hasOk = true; notes.push("签到豆✓" + (j1.msg ? "(" + j1.msg + ")" : "")); records.push("天天神券签到豆：" + (j1.msg || "成功")); }
        else if (j1.code === 1) { hasOk = true; notes.push("签到豆：" + (j1.msg || "未到时间/已领完")); }
        else if (j1.code === 7) needLogin = true;
        else notes.push("签到豆 code=" + j1.code + " " + (j1.msg || ""));
      } else notes.push("签到豆：请求失败");
    } catch (e1) { notes.push("签到豆：异常"); }
  }

  /* 2.2 每日签到领必中符 */
  if (opts.SC_Prop) {
    try {
      var j2 = await post("doAction", {
        parActivityId: act, wm_latitude: lat, wm_longitude: lng, token: token, action: "SiginInGetProp"
      });
      if (j2 && !j2.err) {
        if (j2.code === 0) {
          hasOk = true;
          var sd = j2.data && j2.data.signDays;
          notes.push(sd ? "必中符✓(连签" + sd + "天)" : "必中符：今日已签");
          if (sd) records.push("天天神券签到必中符：连签" + sd + "天");
        } else if (j2.code === 7) needLogin = true;
        else notes.push("必中符 code=" + j2.code + " " + (j2.msg || ""));
      }
    } catch (e2) { notes.push("必中符：异常"); }
  }

  /* 2.3 浏览天天神券 30 豆（portraitId 498） */
  if (opts.SC_BrowseBean) {
    try {
      var j3 = await post("sendTaskRedBean", {
        parActivityId: act, wm_latitude: lat, wm_longitude: lng, token: token, portraitId: "498"
      });
      if (j3 && !j3.err) {
        if (j3.status === 0) { hasOk = true; notes.push("浏览豆+" + (j3.sendBeanCount !== undefined ? j3.sendBeanCount : "30")); records.push("天天神券浏览豆 +" + (j3.sendBeanCount !== undefined ? j3.sendBeanCount : "30")); }
        else if (j3.status === 1) { hasOk = true; notes.push("浏览豆：今日已领"); }
        else if (j3.status === -1) notes.push("浏览豆：portraitId 失效");
      }
    } catch (e3) { notes.push("浏览豆：异常"); }
  }

  /* 2.4 限时抢红包（corepage 有 batchId 才是活动时段） */
  if (opts.SC_Lottery) {
    try {
      var j4 = await post("corepage", {
        parActivityId: act, wm_ctype: w.ctype || "mtandroid", wm_latitude: lat, wm_longitude: lng, token: token
      });
      if (j4 && !j4.err && j4.code === 0 && j4.data && j4.data.batchId) {
        var batchId = j4.data.batchId;
        var j5 = await post("drawlottery", {
          parActivityId: act, wm_latitude: lat, wm_longitude: lng, token: token, batchId: batchId,
          isShareLink: "true", propType: "1", propId: "2"
        });
        if (j5 && j5.code === 0) {
          hasOk = true;
          var name = (j5.data && (j5.data.name || j5.data.showTitle)) || "红包";
          notes.push("抢红包✓" + name);
          records.push("天天神券抢红包：" + name);
          var j6 = await post("acceptRed", { parActivityId: act, wm_latitude: lat, wm_longitude: lng, token: token, batchId: batchId });
          if (j6 && j6.code === 0) notes.push("已入红包库");
        } else if (j5) {
          notes.push("抢红包：" + (j5.msg || ("code=" + j5.code)));
        }
      } else if (j4 && j4.code === 7) {
        needLogin = true;
      } else {
        notes.push("抢红包：非活动时段");
      }
    } catch (e4) { notes.push("抢红包：异常"); }
  }

  if (records.length) addRecords(records);

  if (needLogin && !hasOk) {
    return { name: "天天神券", ok: false, text: "token 失效：重新打开 美团App → 外卖 → 天天神券 页自动更新" };
  }
  if (notes.length === 0) notes.push("子开关已全关");
  return { name: "天天神券", ok: hasOk, text: notes.join("；") };
}

/* ---------------- 3. 买菜币（小象超市 / mall.meituan.com/api/c/mallcoin） ---------------- */

function paramOf(qs, key) {
  var m = String(qs || "").match(new RegExp("(?:^|&)" + key + "=([^&]*)"));
  if (!m) return "";
  try {
    return decodeURIComponent(m[1].replace(/\+/g, " "));
  } catch (e) {
    return m[1];
  }
}

function pickTaskList(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.taskList)) return data.taskList;
  if (data && Array.isArray(data.list)) return data.list;
  if (data && Array.isArray(data.tasks)) return data.tasks;
  if (data && data.data && Array.isArray(data.data)) return data.data;
  return [];
}

async function taskMall(opts) {
  var m = readJSON(MT_KEY.MALL);
  if (!m || !m.query) {
    return { name: "买菜币", ok: false, text: "未抓到会话（打开 美团App → 小象超市 → 我的 → 买菜币页面一次）" };
  }
  var qs = String(m.query).replace(/^\?/, "");
  var userId = paramOf(qs, "userid");
  if (!userId) return { name: "买菜币", ok: false, text: "会话缺少 userid（重新打开买菜币页面）" };
  qs += "&ci=1&page_type=h5&uci=10&channel=7";

  var headers = {
    "Accept": "*/*",
    "Accept-Language": "zh-cn",
    "Referer": m.referer || "https://mall.meituan.com/checkin/home.html",
    "User-Agent": m.ua || DEFAULT_UA,
    "t": m.t || "",
    "Cookie": m.cookie || ""
  };
  var BASE = "https://mall.meituan.com/api/c/mallcoin/checkIn/";
  var utmTerm = paramOf(qs, "utm_term");
  var utmMedium = paramOf(qs, "utm_medium");
  var uuid = paramOf(qs, "uuid");

  function riskMap() {
    return { platform: 5, app: 95, utm_term: utmTerm, uuid: uuid, utm_medium: utmMedium, fingerprint: "" };
  }
  async function get(path, extra) {
    var url = BASE + path + "?" + qs + "&t=" + encodeURIComponent(m.t || "") + (extra ? "&" + extra : "");
    var res = await httpCall("GET", url, headers);
    if (!res.ok) return { err: res.err || "网络失败" };
    var j = safeJSON(res.body);
    if (!j) return { err: "非 JSON (HTTP " + res.status + ")" };
    return j;
  }
  async function postJson(path, obj) {
    var h = copyHeaders(headers);
    h["Content-Type"] = "application/json";
    var url = BASE + path + "?" + qs + "&t=" + encodeURIComponent(m.t || "");
    var res = await httpCall("POST", url, h, JSON.stringify(obj));
    if (!res.ok) return { err: res.err || "网络失败" };
    var j = safeJSON(res.body);
    if (!j) return { err: "非 JSON (HTTP " + res.status + ")" };
    return j;
  }
  function isLoginFail(j) {
    return j && (j.error && /登录/.test(String(j.error.msg || "")) || j.code === 401 || j.code === 403);
  }

  var notes = [];
  var okAny = false;
  var records = [];

  /* 3.1 账户买菜币 */
  var before = null;
  try {
    var j0 = await get("getUserInfo");
    if (j0 && !j0.err && j0.code === 0 && j0.data) before = j0.data.balance;
    if (isLoginFail(j0)) return { name: "买菜币", ok: false, text: "登录失效：重新打开买菜币页面自动更新" };
  } catch (e0) {}

  /* 3.2 每日签到 */
  if (opts.MC_CheckIn) {
    try {
      var j1 = await postJson("userCheckInNew", { userId: userId, riskMap: riskMap() });
      if (j1 && !j1.err) {
        if (j1.code === 0 && j1.data && j1.data.result === true) {
          okAny = true;
          notes.push("签到+" + (j1.data.rewardValue !== undefined ? j1.data.rewardValue : ""));
          records.push("买菜币签到 +" + (j1.data.rewardValue !== undefined ? j1.data.rewardValue : ""));
        } else if (j1.code === 0 && j1.data && j1.data.result === false) {
          okAny = true;
          notes.push("今日已签");
        } else if (isLoginFail(j1)) {
          return { name: "买菜币", ok: false, text: "登录失效：重新打开买菜币页面自动更新" };
        } else {
          notes.push("签到 code=" + j1.code + " " + (j1.msg || j1.message || ""));
        }
      } else {
        notes.push("签到：请求失败");
      }
    } catch (e1) { notes.push("签到：异常"); }
  }

  /* 3.3 分享奖励 */
  if (opts.MC_Share) {
    try {
      var j2 = await get("getShareReward", "shareBusinessType=2&userId=" + userId);
      if (j2 && !j2.err && j2.code === 0 && j2.data) {
        if (j2.data.result === true) { okAny = true; notes.push("分享+" + (j2.data.rewardValue !== undefined ? j2.data.rewardValue : "")); records.push("买菜币分享 +" + (j2.data.rewardValue !== undefined ? j2.data.rewardValue : "")); }
        else { okAny = true; notes.push("分享已领"); }
      }
    } catch (e2) {}
  }

  /* 3.4 任务：领任务 → 逛商品 → 领奖励 */
  if (opts.MC_Task) {
    try {
      var j3 = await get("queryTaskListInfoV2", "userId=" + userId);
      if (j3 && !j3.err && j3.code === 0) {
        var tasks = pickTaskList(j3.data);
        var taken = 0, browsed = 0, claimed = 0;
        for (var i = 0; i < tasks.length && i < 30; i++) {
          var t = tasks[i] || {};
          var bd = String(t.buttonDesc || "");
          if (bd.indexOf("领任务") >= 0) {
            var jt = await get("takeTask", "deviceId=&userId=" + userId + "&taskId=" + t.id + "&activityId=" + t.activityId);
            if (jt && jt.code === 0) taken++;
          }
        }
        for (var i2 = 0; i2 < tasks.length && i2 < 30; i2++) {
          var t2 = tasks[i2] || {};
          var bd2 = String(t2.buttonDesc || "");
          var needClaim = false;
          if (bd2.indexOf("去逛逛") >= 0 && Number(t2.taskFinishCount || 0) < 2) {
            var je = await get("taskEventComplete", "eventType=6");
            if (je && je.code === 0) { browsed++; needClaim = true; }
          }
          if (bd2.indexOf("领奖励") >= 0) needClaim = true;
          if (needClaim) {
            var jr = await get("takeTaskReward", "activityId=" + t2.activityId + "&taskId=" + t2.id + "&taskType=" + t2.taskType + "&userTaskId=" + t2.userTaskId + "&rewardId=" + t2.rewardId);
            if (jr && jr.code === 0 && jr.data && jr.data.result === true) { claimed++; okAny = true; }
          }
        }
        if (taken) okAny = true;
        if (taken || browsed || claimed) {
          notes.push("任务 领" + taken + "/逛" + browsed + "/奖" + claimed);
          if (claimed) records.push("买菜币任务奖励 ×" + claimed);
        }
      }
    } catch (e3) { notes.push("任务：异常"); }
  }

  /* 3.5 3/7 天连签礼包 */
  if (opts.MC_WeekGift) {
    try {
      var j4 = await get("getCheckInMainView", "time=" + Date.now());
      if (j4 && !j4.err && j4.code === 0 && j4.data) {
        var cnt = Number(j4.data.checkInCount || 0);
        var types = String(j4.data.rewardPackageTypes || "");
        if ((cnt === 3 || cnt === 7) && types.indexOf(String(cnt)) === -1) {
          var j5 = await postJson("getWeekContinuousRewardNew", { userId: userId, rewardDate: cnt, riskMap: riskMap() });
          if (j5 && !j5.err && j5.code === 0 && j5.data) {
            okAny = true;
            notes.push(cnt + "天礼包+" + (j5.data.rewardValue !== undefined ? j5.data.rewardValue : ""));
            records.push("买菜币 " + cnt + " 天礼包 +" + (j5.data.rewardValue !== undefined ? j5.data.rewardValue : ""));
          }
        }
      }
    } catch (e4) {}
  }

  /* 3.6 余额与可兑券（只读） */
  try {
    var j6 = await get("getUserInfo");
    if (j6 && !j6.err && j6.code === 0 && j6.data) notes.unshift("余额 " + (before !== null ? before + "→" : "") + j6.data.balance);
    if (opts.MC_Coupon) {
      var j7 = await get("couponList");
      if (j7 && !j7.err && j7.code === 0 && Array.isArray(j7.data)) {
        var affordable = j7.data.filter(function (c) { return Number(j6 && j6.data ? j6.data.balance : 0) * 100 >= Number(c.sellPrice || 0); }).length;
        if (affordable > 0) notes.push("可兑券 " + affordable + " 种");
      }
    }
  } catch (e6) {}

  if (records.length) addRecords(records);

  return { name: "买菜币", ok: okAny, text: notes.join("，") || "无结果" };
}

/* ---------------- 4. 福利社 / 惠省领券 ---------------- */

async function taskFulishe(opts) {
  if (!opts.FS_SendCoupon) return { name: "福利社领券", ok: false, text: "已关闭（FS_SendCoupon）" };
  var f = readJSON(MT_KEY.FULISHE) || {};
  var jar = readJSON(MT_KEY.COOKIE) || {};
  var token = f.wm_logintoken || f.token || jar.wm_logintoken || "";
  if (!token) {
    return { name: "福利社领券", ok: false, text: "未抓到 token（打开 美团App/小程序 福利社·惠省 领一次券）" };
  }
  var url = "https://media.meituan.com/fulishemini/couponActivity/sendCouponWork";
  var headers = {
    "Content-Type": "application/json",
    "User-Agent": f.ua || DEFAULT_UA,
    "token": token
  };
  if (f.cookie) headers["Cookie"] = f.cookie;
  var res = await httpCall("POST", url, headers, JSON.stringify({ token: token, aiScene: "", version: 2 }));
  if (!res.ok) return { name: "福利社领券", ok: false, text: "网络失败：" + (res.err || "") };
  var j = safeJSON(res.body);
  if (!j) return { name: "福利社领券", ok: false, text: "HTTP " + res.status + " 返回非 JSON：" + res.body.slice(0, 80) };
  if (j.code === 200) {
    var list = j.data && j.data.couponList;
    if (Array.isArray(list) && list.length) {
      var names = [];
      for (var i = 0; i < list.length && i < 6; i++) {
        var c = list[i] || {};
        var val = c.couponValue !== undefined ? Number(c.couponValue) / 100 : null;
        names.push((c.couponName || "券") + (val !== null ? " 减" + val + "元" : ""));
      }
      addRecords(["福利社领券：" + names.join("、")]);
      return { name: "福利社领券", ok: true, text: "领取 " + list.length + " 张：" + names.join("，") };
    }
    return { name: "福利社领券", ok: true, text: "接口成功，本次无可领券" };
  }
  if (j.code === 1014) return { name: "福利社领券", ok: true, text: "今日已领" };
  if (j.code === 401 || j.code === 403) return { name: "福利社领券", ok: false, text: "登录失效：" + (j.msg || "") };
  return { name: "福利社领券", ok: false, text: "code=" + j.code + " " + (j.msg || "") };
}

/* ---------------- 5. 学习到的其它活动请求（MT_LEARNED 重放） ---------------- */

async function taskLearned(opts) {
  if (!opts.LEARN_Replay) return { name: "学习请求", ok: false, text: "已关闭（LEARN_Replay）" };
  var list = readJSON(MT_KEY.LEARNED);
  if (!Array.isArray(list) || list.length === 0) {
    return { name: "学习请求", ok: true, text: "暂无学习到的活动请求（在 App 里手动点一次领取即可被抓取）" };
  }
  var okN = 0, failN = 0;
  for (var i = 0; i < list.length; i++) {
    var it = list[i];
    if (!it || !it.url) continue;
    var res = await httpCall(it.method || "POST", it.url, it.headers || {}, it.body || "");
    var ok = false;
    if (res.ok) {
      var j = safeJSON(res.body);
      if (j) {
        if (j.code === 0 || j.code === 200 || j.code === "0" || j.code === "200" || j.success === true) ok = true;
      } else if (res.status === 200) {
        ok = true;
      }
    }
    if (ok) okN++; else failN++;
  }
  return { name: "学习请求", ok: okN > 0, text: "重放 " + list.length + " 条：成功 " + okN + " / 失败 " + failN };
}

/* ---------------- 状态 / 主入口 ---------------- */

function buildStatusLines() {
  var lines = [];
  var jar = readJSON(MT_KEY.COOKIE) || {};
  var sign = readJSON(MT_KEY.SIGN);
  var w = readJSON(MT_KEY.WAIMAI);
  var m = readJSON(MT_KEY.MALL);
  var f = readJSON(MT_KEY.FULISHE);
  var learned = readJSON(MT_KEY.LEARNED);
  var state = readJSON(MT_KEY.STATE);
  var records = loadRecords();

  lines.push("登录 token：" + maskToken(jar.token || jar.wm_logintoken || ""));
  lines.push("Cookie：" + (jar.i ? "i.meituan.com ✓" : "i.meituan.com ✗") + " / " + (jar.waimai ? "waimai ✓" : "waimai ✗") + " / " + (jar.mall ? "mall ✓" : "mall ✗") + " / " + (jar.media ? "media ✓" : "media ✗"));
  lines.push("红包签到请求：" + (sign && sign.url ? "已抓取 · " + bjTimeText(sign.ts) : "未抓取"));
  lines.push("天天神券：" + (w && w.token ? "已抓取 · token " + maskToken(w.token) : "未抓取"));
  lines.push("买菜币：" + (m && m.query ? "已抓取 · " + bjTimeText(m.ts) : "未抓取"));
  lines.push("福利社：" + (f && (f.wm_logintoken || f.token) ? "已抓取 · " + bjTimeText(f.ts) : "未抓取"));
  lines.push("学习活动请求：" + (Array.isArray(learned) ? learned.length : 0) + " 条");
  lines.push("领取记录：" + records.length + " 条");
  if (state && state.time) {
    lines.push("上次运行：" + state.time);
    var rs = Array.isArray(state.results) ? state.results : [];
    for (var i = 0; i < rs.length; i++) {
      lines.push("  " + (rs[i].ok ? "✓ " : "✗ ") + rs[i].name + "：" + rs[i].text);
    }
  } else {
    lines.push("上次运行：暂无记录");
  }
  return lines;
}

function clearAll() {
  var keys = [MT_KEY.COOKIE, MT_KEY.SIGN, MT_KEY.WAIMAI, MT_KEY.MALL, MT_KEY.FULISHE, MT_KEY.LEARNED, MT_KEY.STATE, MT_KEY.RECORDS];
  for (var i = 0; i < keys.length; i++) {
    try { $persistentStore.write("", keys[i]); } catch (e) {}
  }
}

var GROUP_KEYS = { sign: "EnableSign", shenquan: "EnableShenquan", mall: "EnableMall", fulishe: "EnableFulishe", learn: "EnableLearn" };
var GROUP_NAMES = { sign: "红包签到", shenquan: "天天神券", mall: "买菜币", fulishe: "福利社领券", learn: "学习请求" };

(async function main() {
  var args = parseArgs(typeof $argument !== "undefined" ? $argument : "");

  if (args.clear === "1") {
    clearAll();
    try { $notification.post(NOTIFY_TITLE, "已清空本机抓取内容", "重新打开美团 App 对应页面即可再抓取"); } catch (e) {}
    return $done();
  }

  if (args.status === "1" || args.mode === "status") {
    var lines = buildStatusLines();
    console.log("[美团签到] 状态\n" + lines.join("\n"));
    try { $notification.post(NOTIFY_TITLE + " · 状态", lines[0], lines.slice(1).join("\n")); } catch (e) {}
    return $done();
  }

  var opts = loadOpts();
  var taskArg = String(args.tasks || "all").toLowerCase();
  var all = taskArg === "all" || taskArg === "" || taskArg === "true";
  function want(name) {
    if (all) return true;
    return ("," + taskArg + ",").indexOf("," + name + ",") >= 0;
  }

  var results = [];
  var order = ["sign", "shenquan", "mall", "fulishe", "learn"];
  for (var i = 0; i < order.length; i++) {
    var name = order[i];
    if (!want(name)) continue;
    if (!opts[GROUP_KEYS[name]]) {
      results.push({ name: GROUP_NAMES[name], ok: false, text: "已关闭（面板开关）" });
      continue;
    }
    try {
      var r;
      if (name === "sign") r = await taskSign(opts);
      else if (name === "shenquan") r = await taskShenquan(opts);
      else if (name === "mall") r = await taskMall(opts);
      else if (name === "fulishe") r = await taskFulishe(opts);
      else r = await taskLearned(opts);
      results.push(r);
    } catch (err) {
      results.push({ name: GROUP_NAMES[name], ok: false, text: "异常：" + (err && err.message ? err.message : String(err)) });
    }
  }

  var now = Date.now();
  var subtitle = results.map(function (r) { return r.name + (r.ok ? " ✓" : " ✗"); }).join(" · ");
  var body = results.map(function (r) { return r.name + "：" + r.text; }).join("\n");
  console.log("[美团签到] " + bjTimeText(now) + "\n" + body);
  try {
    var prev = readJSON(MT_KEY.STATE) || {};
    var hist = Array.isArray(prev.history) ? prev.history.slice(-9) : [];
    hist.push({ ts: now, time: bjTimeText(now), results: results });
    writeJSON(MT_KEY.STATE, { ts: now, time: bjTimeText(now), results: results, history: hist });
  } catch (e2) {}
  try { $notification.post(NOTIFY_TITLE, subtitle, body); } catch (e3) {}
  return $done();
})();
