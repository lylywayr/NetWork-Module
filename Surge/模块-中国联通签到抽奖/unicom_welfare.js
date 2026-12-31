/*
 * 中国联通「福利中心」面板脚本 (Surge) v1.3.0
 * 功能：
 *  - 在中国联通 App「我的」页注入「福利中心」入口（与「我的订单」并排）
 *  - 面板内容：今日签到情况 / 各活动独立开关 / 领取记录 / 获奖记录 / 未接入自动说明 / 清空签到账号
 *  - 提供 /unicompure/(get|state|save|reset|clear_sign) 面板接口（读写 Surge 本地存储）
 *  - 不再包含任何去广告/净化逻辑
 *  - v1.3.0：入口更醒目——「我的」页顶部红色「福利中心 · 活动面板」横幅 + 我的订单旁「福利中心」瓦片加红色「福利」角标/红字
 *  - v1.2.0：每个活动可点进二级详情页（活动说明 / 接口步骤 / 内部功能子开关 / 今日结果）；新增 24 个子开关默认值
 *  - v1.1.0：新增账号级启用/停用（/unicompure/account，写回 UNICOM_SIGN_ACCOUNTS 的 enabled）；面板增加账号管理、今日执行明细与活动详情说明
 */

const STORE_KEY = "UNICOM_PURE_SETTINGS";
const SIGN_ACCOUNTS_KEY = "UNICOM_SIGN_ACCOUNTS_V1";
const SIGN_STATE_KEY = "UNICOM_SIGN_STATE";

const DEFAULT_OPTS = {
  EnableSign: true,
  SignCapture: true,
  EnableTask: true,
  EnableExchange: true,
  EnableSignDouble: true,
  EnableMonthGift: true,
  EnableMonthLottery: true,
  EnableBigWheel: true,
  EnableExchangeTask: true,
  EnableFloatingTask: true,
  SignDaySign: true,
  SignRefreshAfter: true,
  SignRenew: true,
  SignBalanceQuery: true,
  SignDoubleSubmit: true,
  MonthGiftClaim: true,
  TaskTagList: true,
  TaskVideo: true,
  TaskActivity: true,
  TaskThirdParty: true,
  TaskOrderId: true,
  TaskAutoClaim: true,
  ExchangeTaskComplete: true,
  ExchangeTaskClaim: true,
  FloatingAccomplish: true,
  FloatingClaim: true,
  MonthLotteryRetry: true,
  BigWheelOnce: false,
  ExchangePickCheapest: true,
  ExchangeOncePerDay: true,
  CaptureOnline: true,
  CaptureTelephone: true,
  CaptureIntegral: true,
  CaptureContinuous: true,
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

const ARG_ALIAS = {
  enablesign: "EnableSign",
  signcapture: "SignCapture",
  autotask: "EnableTask",
  enabletask: "EnableTask",
  enablelottery: "EnableLottery",
  enableexchange: "EnableExchange",
  autolottery: "EnableLottery",
  autoexchange: "EnableExchange",
  autosigndouble: "EnableSignDouble",
  automonthgift: "EnableMonthGift",
  automonthlottery: "EnableMonthLottery",
  autobigwheel: "EnableBigWheel",
  autoexchangetask: "EnableExchangeTask",
  autofloatingtask: "EnableFloatingTask",
};

function parseArgs(raw) {
  const opts = Object.assign({}, DEFAULT_OPTS);
  const map = parseRawArgMap(raw);
  Object.keys(map).forEach((k) => {
    const key = ARG_ALIAS[k.toLowerCase()] || k;
    const v = toBool(map[k]);
    if (key in opts && v !== null) opts[key] = v;
  });
  return opts;
}

const RAW_ARG_STR = typeof $argument === "string" ? $argument : "";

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

function readSignAccounts() {
  try {
    const raw = $persistentStore.read(SIGN_ACCOUNTS_KEY);
    const arr = raw ? safeParse(raw) : null;
    return Array.isArray(arr) ? arr.filter((x) => isPlainObj(x)) : [];
  } catch (e) {
    return [];
  }
}

function signAccountsSummary() {
  return readSignAccounts().map((a) => ({ mobile: String(a.mobile || ""), enabled: a.enabled !== false }));
}

function setAccountEnabled(mobile, enabled) {
  try {
    const list = readSignAccounts();
    let found = false;
    for (let i = 0; i < list.length; i++) {
      if (String(list[i].mobile || "") === String(mobile)) {
        list[i].enabled = !!enabled;
        found = true;
      }
    }
    if (!found) return { ok: false, err: "未找到该账号" };
    const serialized = JSON.stringify(list);
    if ($persistentStore.write(serialized, SIGN_ACCOUNTS_KEY) === false) return { ok: false, err: "写入失败" };
    if ($persistentStore.read(SIGN_ACCOUNTS_KEY) !== serialized) return { ok: false, err: "回读校验失败" };
    return { ok: true, accounts: signAccountsSummary() };
  } catch (e) {
    return { ok: false, err: "异常: " + (e && e.message ? e.message : String(e)) };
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

  if (/\/unicompure\/account(\?|$)/.test(url)) {
    const incoming = safeParse(($request && $request.body) || "");
    if (!isPlainObj(incoming) || !incoming.mobile) return $done(jsonResp(200, { ok: false, err: "参数缺失" }));
    const res = setAccountEnabled(String(incoming.mobile), incoming.enabled !== false);
    if (!res.ok) return $done(jsonResp(200, { ok: false, err: res.err }));
    return $done(jsonResp(200, { ok: true, accounts: res.accounts }));
  }

  if (/\/unicompure\/get(\?|$)/.test(url)) {
    return $done(jsonResp(200, { ok: true, opts: OPTS, signCount: getSignAccountCount(), accounts: signAccountsSummary() }));
  }

  if (/\/unicompure\/state(\?|$)/.test(url)) {
    let st = null;
    try {
      const raw = $persistentStore.read(SIGN_STATE_KEY);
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

function injectIntoHead(html, snippet) {
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, snippet + "</head>");
  }
  return snippet + html;
}

const WELFARE_SCRIPT = "<script>(function(){\nif(window.__unicomWelfareLoaded)return;window.__unicomWelfareLoaded=true;\nvar ACT_GROUPS=[\n{title:'签到',items:[\n['EnableSign','自动签到','每天自动完成签到中心签到','signin/getContinuous → signin/daySign；奖励话费红包 / 积分'],\n['EnableSignDouble','签到翻倍','后端下发 doubleBtn.taskId 时自动提交翻倍','signin/bannerAdPlayingLogo：看激励视频翻倍今日签到红包'],\n['EnableMonthGift','月签有礼','自动领取月签任务奖励（连续 3 个月话费红包）','floor/getMonthSign → task/getTaskReward（taskStatus=1 时）']\n]},\n{title:'任务',items:[\n['EnableTask','每日任务','taskList 全部任务自动完成 + 领话费红包','task/taskList type=0/1/2/4（含 tagList）→ completeTask（gettaskip 生成 orderId）→ getTaskReward；含激励视频 / 第三方任务尝试'],\n['EnableExchangeTask','兑换页任务','兑换页任务自动完成并领奖','exchangePage/getTasks → completeTask → taskReward'],\n['EnableFloatingTask','浮窗任务','首页浮窗任务自动完成并领奖','floatingTask/accomplishFloatingTask → getFloatingPrize']\n]},\n{title:'抽奖',items:[\n['EnableMonthLottery','月签抽奖','每月月签抽奖','monthSign/msLottery → msLotteryResult'],\n['EnableBigWheel','大转盘','六宫格大转盘（消耗话费红包，每日≤3 次）','lottery/lottery → lotteryResult；服务端 lotteryCount 限制每日次数']\n]},\n{title:'兑换',items:[\n['EnableExchange','话费券兑换','话费红包余额足够且正在抢兑时自动兑换话费抵扣券','new_convert/prizeList → convert/prizeConvert → prizeConvertResult；抢兑中且余额≥门槛时兑最便宜一张，每天最多 1 次']\n]},\n{title:'其它',items:[\n['SignCapture','抓取签到凭证','打开签到页时自动抓取账号凭证（关掉后不再抓新账号）','抓 onLine.htm / getTelephone / getIntegral / getContinuous 的 cookie、UA、deviceCode、onlineBody；登录态过期自动续期']\n]}\n];\nvar MANUAL_ACTS=[\n['福利月月冲（活动中心）','联通 App → 活动中心 → 福利月月冲：每日签到礼、月月登录礼抽奖、充值礼领券；小程序加密包 + APPLET 私有签名，暂未接入自动，需手动。'],\n['通通乡村','农事种植小游戏：每日签到、任务领碳能量；需沃支付登录态，暂未接入自动，需手动。'],\n['积分商城 / 权益超市','App 内的积分兑换与权益活动，暂不自动。']\n];\nvar ACT_DETAILS={\nEnableSign:{name:'自动签到',desc:'每天 08:15 定时任务自动执行：先查今日签到状态，未签到则提交 daySign；签到成功后刷新连签并查询红包 / 积分。',steps:['signin/getContinuous 查询今日是否已签 + doubleBtn.taskId','signin/daySign 提交签到（话费红包 / 积分）','签到成功 → 重新 getContinuous 刷新连签'],subs:[['SignDaySign','提交每日签到','调用 signin/daySign 完成今日签到'],['SignRefreshAfter','签到后刷新连签','签到成功后重新查 getContinuous 更新连签天数'],['SignRenew','登录态自动续期','每次运行先用 onLine.htm 凭证刷新 token'],['SignBalanceQuery','查询话费红包 / 积分','调用 getTelephone / getIntegral 刷新余额并写入状态']]},\nEnableSignDouble:{name:'签到翻倍',desc:'后端在 getContinuous / daySign 里下发 doubleBtn.taskId 时，提交 task/bannerAdPlayingLogo 翻倍今日签到奖励（激励视频）。',steps:['getContinuous / daySign 响应里的 doubleBtn.taskId','task/bannerAdPlayingLogo 提交翻倍（orderId + imei + taskId）','成功 → 今日签到红包翻倍'],subs:[['SignDoubleSubmit','提交翻倍任务','开启后才会提交 bannerAdPlayingLogo（关闭 = 只记录不提交）']]},\nEnableMonthGift:{name:'月签有礼',desc:'月签任务（连续 3 个月额外话费红包）：floor/getMonthSign 里 taskStatus=1 的任务自动领奖。',steps:['floor/getMonthSign 列出月签任务','taskStatus=1 的调 task/getTaskReward?taskType=30'],subs:[['MonthGiftClaim','自动领取月签奖励','关闭后只看不领']]},\nEnableTask:{name:'每日任务',desc:'每日任务：task/taskList（type 0/1/2/4 + tagList）逐条 completeTask → getTaskReward 领话费红包。',steps:['task/taskList?type=0/1/2/4 拉任务','gettaskip 生成 orderId','task/completeTask {taskId,orderId,systemCode:QDQD}','task/getTaskReward?taskId= 领奖'],subs:[['TaskTagList','拉取标签任务 tagList','type=2 响应里 tagList.taskDTOList 一并处理'],['TaskVideo','尝试激励视频任务（type 1/9）','有视频广告任务时提交 completeTask 尝试'],['TaskActivity','尝试活动类任务（type 3）','活动类任务（如抽视频会员）提交尝试'],['TaskThirdParty','尝试第三方 App 任务（type 8）','百度签到等第三方任务提交尝试'],['TaskOrderId','生成 orderId','completeTask 前调 gettaskip 生成 32 位随机 orderId'],['TaskAutoClaim','自动领奖','任务完成后调 task/getTaskReward 领奖']]},\nEnableExchangeTask:{name:'兑换页任务',desc:'兑换页任务：exchangePage/getTasks 任务自动完成并领奖。',steps:['exchangePage/getTasks 拉列表','completionStatus=1 → completeTask','completionStatus=0 → taskReward 领奖'],subs:[['ExchangeTaskComplete','自动完成任务','调 exchangePage/completeTask'],['ExchangeTaskClaim','自动领奖','调 exchangePage/taskReward']]},\nEnableFloatingTask:{name:'浮窗任务',desc:'首页浮窗任务：floatingTask/accomplishFloatingTask → getFloatingPrize 领奖。',steps:['floatingTask/getFloatingTask 查任务','accomplishFloatingTask 提交（每天 1 次）','isReward=1 且 winner=1 → getFloatingPrize 领奖'],subs:[['FloatingAccomplish','提交浮窗任务','调 floatingTask/accomplishFloatingTask'],['FloatingClaim','领取浮窗奖励','调 floatingTask/getFloatingPrize']]},\nEnableMonthLottery:{name:'月签抽奖',desc:'每月月签抽奖：monthSign/getMsInfo 未抽过时 msLottery 抽奖 → msLotteryResult 取结果。',steps:['monthSign/getMsInfo 查 isLottery','monthSign/msLottery 抽奖（返回 uuid）','monthSign/msLotteryResult 查结果（0004 处理中重试）'],subs:[['MonthLotteryRetry','结果重试轮询','0004 处理中时最多重试 3 次（关闭 = 只查 1 次）']]},\nEnableBigWheel:{name:'大转盘',desc:'六宫格大转盘：消耗话费红包值抽奖，服务端 lotteryCount 限每日 ≤3 次。',steps:['activity/configuration 查单次消耗 lotteryAmount','phone/getPhoneBill 查红包余额 redEnvelope','lottery/lotteryCount 查剩余次数','lottery/lottery → lotteryResult 抽奖（最多 3 次）'],subs:[['BigWheelOnce','每天只抽 1 次','开启后不管剩余次数，每天最多抽 1 次（默认关闭）']]},\nEnableExchange:{name:'话费券兑换',desc:'话费券兑换：话费红包余额 ≥ 券门槛且「抢兑中」时自动兑换话费抵扣券。',steps:['new_convert/prizeList 列举抢兑中场次','convert/getTelephone 查话费红包余额','convert/prizeConvert 兑换 → prizeConvertResult 查结果'],subs:[['ExchangePickCheapest','只兑最便宜的可负担券','开启 = 选 eb_count 最小的可负担券；关闭 = 选面值最大的可负担券'],['ExchangeOncePerDay','每天最多兑换 1 次','开启 = 当天成功过就不再兑']]},\nSignCapture:{name:'抓取签到凭证',desc:'打开签到页 / 续期页时抓取该账号的 cookie、UA、deviceCode、onlineBody，凭证只存在本机 Surge。',steps:['loginxx onLine.htm → 续期凭证 onlineBody + appUA','getTelephone / getIntegral / getContinuous → 更新 cookie + webUA'],subs:[['CaptureOnline','抓 onLine.htm 续期凭证','含 token_online 的请求体，用于自动续期'],['CaptureTelephone','抓 getTelephone','话费红包查询时更新凭证'],['CaptureIntegral','抓 getIntegral','积分查询时更新凭证'],['CaptureContinuous','抓 getContinuous','签到状态查询时更新凭证']]}\n};\nvar ICON=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='11' fill='%23e60012'/%3E%3Ctext x='12' y='17' font-size='13' text-anchor='middle' fill='%23fff'%3E%E7%A6%8F%3C/text%3E%3C/svg%3E\";\nvar CSS=\"#unicom-welf-mask{position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(0,0,0,.55);z-index:99998;display:none;}#unicom-welf-mask.show{display:block;}#unicom-welf-sheet{position:absolute;left:0;right:0;bottom:0;top:6%;background:#f2f3f5;border-radius:16px 16px 0 0;display:flex;flex-direction:column;overflow:hidden;}#unicom-welf-sheet .uw-hd{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;background:#fff;border-bottom:1px solid #eee;flex:none;}#unicom-welf-sheet .uw-hd-t{font-size:17px;font-weight:600;color:#222;}#unicom-welf-sheet .uw-hd-x{border:0;background:#f2f3f5;color:#666;font-size:20px;line-height:28px;width:28px;height:28px;border-radius:50%;}#unicom-welf-sheet .uw-bd{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 12px 20px;}#unicom-welf-sheet .uw-title{font-size:12px;color:#888;margin:10px 4px 6px;}#unicom-welf-sheet .uw-card{background:#fff;border-radius:12px;padding:6px 12px;margin-bottom:6px;}#unicom-welf-sheet .uw-row{display:flex;align-items:center;justify-content:space-between;padding:9px 0;border-bottom:1px solid #f3f3f3;}#unicom-welf-sheet .uw-row:last-child{border-bottom:0;}#unicom-welf-sheet .uw-name{font-size:15px;color:#222;}#unicom-welf-sheet .uw-desc{font-size:11px;color:#999;margin-top:2px;}#unicom-welf-sheet .uw-acc{font-size:13px;color:#333;padding:8px 0;border-bottom:1px dashed #eee;line-height:1.6;}#unicom-welf-sheet .uw-acc:last-child{border-bottom:0;}#unicom-welf-sheet .uw-muted{font-size:12px;color:#999;padding:8px 0;line-height:1.6;}#unicom-welf-sheet .uw-rec{font-size:12px;color:#555;padding:7px 0;border-bottom:1px dashed #eee;line-height:1.5;}#unicom-welf-sheet .uw-rec:last-child{border-bottom:0;}#unicom-welf-sheet .uw-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#ccc;margin-right:5px;vertical-align:1px;}#unicom-welf-sheet .uw-dot.ok{background:#00b578;}#unicom-welf-sheet .uw-ft{display:flex;gap:10px;padding:10px 14px;background:#fff;border-top:1px solid #eee;flex:none;}#unicom-welf-sheet .uw-btn{flex:1;border:0;border-radius:10px;padding:11px 0;font-size:15px;}#unicom-welf-sheet .uw-btn-re{background:#f2f3f5;color:#333;}#unicom-welf-sheet .uw-btn-save{background:#e60012;color:#fff;}#unicom-welf-toast{position:fixed;left:50%;bottom:120px;transform:translateX(-50%);background:rgba(0,0,0,.78);color:#fff;font-size:13px;padding:8px 16px;border-radius:18px;z-index:100000;display:none;max-width:80%;text-align:center;}#unicom-welf-sheet .uw-sw{position:relative;display:inline-block;width:44px;height:24px;flex:none;margin-left:10px;}#unicom-welf-sheet .uw-sw input{display:none;}#unicom-welf-sheet .uw-sl{position:absolute;left:0;top:0;right:0;bottom:0;background:#ddd;border-radius:12px;transition:.2s;}#unicom-welf-sheet .uw-sl:before{content:'';position:absolute;width:20px;height:20px;left:2px;top:2px;background:#fff;border-radius:50%;transition:.2s;}#unicom-welf-sheet .uw-sw input:checked+.uw-sl{background:#e60012;}#unicom-welf-sheet .uw-sw input:checked+.uw-sl:before{transform:translateX(20px);}#unicom-welf-sheet .uw-mini{border:0;background:#f2f3f5;color:#e60012;font-size:12px;padding:6px 10px;border-radius:14px;}#unicom-welf-sheet .uw-cnt{font-size:12px;color:#888;}\";\nfunction esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;');}\nfunction maskMobile(m){m=String(m||'');if(m.length<7)return m;return m.slice(0,3)+'****'+m.slice(-4);}\nfunction pad2(n){return n<10?'0'+n:''+n;}\nfunction fmtTs(ts){var d=new Date(ts);return pad2(d.getMonth()+1)+'-'+pad2(d.getDate())+' '+pad2(d.getHours())+':'+pad2(d.getMinutes());}\nfunction toast(msg){var t=document.getElementById('unicom-welf-toast');if(!t){t=document.createElement('div');t.id='unicom-welf-toast';document.body.appendChild(t);}t.textContent=msg;t.style.display='block';clearTimeout(t._tm);t._tm=setTimeout(function(){t.style.display='none';},2200);}\nfunction ensureStyle(){if(document.getElementById('unicom-welf-style'))return;var st=document.createElement('style');st.id='unicom-welf-style';st.textContent=CSS;(document.head||document.documentElement).appendChild(st);}\nvar STATE=null,OPTS=null,SIGNCOUNT=0,ACCOUNTS=null,DETAIL=null;\nfunction buildMainHtml(){\nvar html='';\nhtml+='<div class=\"uw-title\">今日签到情况</div><div class=\"uw-card\">';\nif(!STATE){\nhtml+='<div class=\"uw-muted\">暂无运行记录。定时任务每天 08:15 自动执行（Surge 脚本 Unicom-Sign-Task），也可在 Surge 里手动运行一次。</div>';\n}else{\nhtml+='<div class=\"uw-muted\">最近执行：'+esc(STATE.timeText||'')+'</div>';\nvar accs=Array.isArray(STATE.accounts)?STATE.accounts:[];\nif(!accs.length)html+='<div class=\"uw-muted\">本次运行没有账号结果（可能未抓到凭证或登录态失效）</div>';\nfor(var i=0;i<accs.length;i++){var a=accs[i];\nvar signTxt=a.todaySigned===null||a.todaySigned===undefined?'暂无状态':(a.todaySigned?'今日已签':'今日未签');\nhtml+='<div class=\"uw-acc\"><span class=\"uw-dot '+(a.todaySigned?'ok':'')+'\"></span><b>'+esc(maskMobile(a.mobile))+'</b>'+(a.enabled===false?'　<span style=\"color:#999\">已停用</span>':'')+'　'+signTxt+(a.streak?'　连签 '+esc(a.streak)+' 天':'')+(a.hongbao!=null?'　话费红包 '+esc(a.hongbao)+' 元':'')+(a.jifen!=null?'　积分 '+esc(a.jifen):'')+'</div>';\n}\n}\nhtml+='<div class=\"uw-row\"><span class=\"uw-cnt\">已保存 <b id=\"uw-sign-cnt\">'+SIGNCOUNT+'</b> 个签到账号</span><button class=\"uw-mini\" id=\"uw-clear-sign\" type=\"button\">清空账号</button></div>';\nhtml+='</div>';\nhtml+='<div class=\"uw-title\">账号管理（单独启用 / 停用）</div><div class=\"uw-card\">';\nvar alist=Array.isArray(ACCOUNTS)?ACCOUNTS:[];\nif(!alist.length){html+='<div class=\"uw-muted\">暂无已保存账号：打开一次联通 App 签到页即可抓取当前账号。</div>';}\nfor(var ai=0;ai<alist.length;ai++){var ac=alist[ai];\nvar st=null;if(STATE&&Array.isArray(STATE.accounts)){for(var si=0;si<STATE.accounts.length;si++){if(STATE.accounts[si].mobile===ac.mobile){st=STATE.accounts[si];break;}}}\nvar sub=st?((st.todaySigned===null||st.todaySigned===undefined?'暂无状态':(st.todaySigned?'今日已签':'今日未签'))+(st.streak?' · 连签 '+st.streak+' 天':'')+(st.hongbao!=null?' · 红包 '+st.hongbao+' 元':'')+(st.jifen!=null?' · 积分 '+st.jifen:'')):'暂无本次记录';\nvar on=ac.enabled!==false;\nhtml+='<div class=\"uw-row\"><div><div class=\"uw-name\">'+esc(maskMobile(ac.mobile))+'</div><div class=\"uw-desc\">'+esc(sub)+'</div></div><label class=\"uw-sw\"><input type=\"checkbox\" data-acct=\"'+esc(ac.mobile)+'\"'+(on?' checked':'')+'><span class=\"uw-sl\"></span></label></div>';\n}\nif(alist.length)html+='<div class=\"uw-muted\">关闭后该账号不参与自动签到 / 任务 / 抽奖，凭证保留，可随时重新开启。</div>';\nhtml+='</div>';\nhtml+='<div class=\"uw-title\">活动开关</div><div class=\"uw-card\">';\nvar first=true;\nfor(var g=0;g<ACT_GROUPS.length;g++){var grp=ACT_GROUPS[g];\nif(!first)html+='<div style=\"height:8px\"></div>';\nhtml+='<div style=\"font-size:12px;color:#e60012;padding:8px 0 2px;font-weight:600\">'+esc(grp.title)+'</div>';first=false;\nfor(var j=0;j<grp.items.length;j++){var it=grp.items[j];var k=it[0];\nvar on=OPTS?!!OPTS[k]:true;\nhtml+='<div class=\"uw-row\"><div data-detail=\"'+k+'\" style=\"flex:1;padding-right:8px\"><div class=\"uw-name\">'+esc(it[1])+' <span style=\"color:#bbb;font-weight:400;font-size:13px\">›</span></div><div class=\"uw-desc\">'+esc(it[2])+'</div></div><label class=\"uw-sw\"><input type=\"checkbox\" data-k=\"'+k+'\"'+(on?' checked':'')+'><span class=\"uw-sl\"></span></label></div>';\n}\n}\nhtml+='</div>';\nhtml+='<div class=\"uw-title\">今日执行明细</div><div class=\"uw-card\">';\nvar anyNotes=false;\nif(STATE&&Array.isArray(STATE.accounts)){\nfor(var ni=0;ni<STATE.accounts.length;ni++){var na=STATE.accounts[ni];\nif(!Array.isArray(na.notes)||!na.notes.length)continue;anyNotes=true;\nhtml+='<div class=\"uw-acc\"><b>'+esc(maskMobile(na.mobile))+'</b>'+(na.enabled===false?'　<span style=\"color:#999\">已停用</span>':'')+'<div style=\"font-size:12px;color:#666;margin-top:4px;line-height:1.7\">'+esc(na.notes.join('｜'))+'</div></div>';\n}\n}\nif(!anyNotes)html+='<div class=\"uw-muted\">暂无明细（下次执行后显示每个账号的签到 / 任务 / 抽奖结果）</div>';\nhtml+='</div>';\nhtml+='<div class=\"uw-title\">领取记录 / 获奖记录</div><div class=\"uw-card\">';\nvar recs=STATE&&Array.isArray(STATE.records)?STATE.records:[];\nif(!recs.length){html+='<div class=\"uw-muted\">暂无记录（每天自动执行后，签到 / 领奖 / 中奖结果会记录在这里）</div>';}\nelse{for(var r=recs.length-1;r>=0&&r>=recs.length-40;r--){var rec=recs[r];\nhtml+='<div class=\"uw-rec\">'+esc(fmtTs(rec.ts))+' · '+esc(maskMobile(rec.mobile))+' · '+esc(rec.text)+'</div>';}\n}\nhtml+='</div>';\nhtml+='<div class=\"uw-title\">未接入自动（需手动）</div><div class=\"uw-card\">';\nfor(var m=0;m<MANUAL_ACTS.length;m++){\nhtml+='<div class=\"uw-row\" style=\"display:block\"><div class=\"uw-name\">'+esc(MANUAL_ACTS[m][0])+'</div><div class=\"uw-desc\" style=\"line-height:1.6\">'+esc(MANUAL_ACTS[m][1])+'</div></div>';\n}\nhtml+='</div>';\nreturn html;\n}\nfunction buildDetailHtml(key){\nvar d=ACT_DETAILS[key];if(!d)return buildMainHtml();\nvar html='';\nhtml+='<div style=\"display:flex;align-items:center;gap:10px;margin:2px 2px 8px\"><button id=\"uw-back\" type=\"button\" style=\"border:0;background:#fff;border-radius:8px;padding:6px 12px;font-size:13px;color:#e60012\">‹ 活动列表</button><span style=\"font-size:16px;font-weight:600;color:#222\">'+esc(d.name)+'</span></div>';\nvar on=OPTS?!!OPTS[key]:true;\nhtml+='<div class=\"uw-card\"><div class=\"uw-row\"><div><div class=\"uw-name\">启用「'+esc(d.name)+'」</div><div class=\"uw-desc\">总开关：关闭后整个活动都不执行</div></div><label class=\"uw-sw\"><input type=\"checkbox\" data-k=\"'+key+'\"'+(on?' checked':'')+'><span class=\"uw-sl\"></span></label></div></div>';\nhtml+='<div class=\"uw-title\">活动说明</div><div class=\"uw-card\"><div class=\"uw-desc\" style=\"font-size:12px;color:#555;line-height:1.7\">'+esc(d.desc)+'</div>';\nfor(var i=0;i<d.steps.length;i++){html+='<div class=\"uw-rec\" style=\"border-bottom:0;padding:3px 0\">'+(i+1)+'. '+esc(d.steps[i])+'</div>';}\nhtml+='</div>';\nhtml+='<div class=\"uw-title\">内部功能开关</div><div class=\"uw-card\">';\nvar subs=d.subs||[];\nif(!subs.length){html+='<div class=\"uw-muted\">该活动没有可拆分的内部功能。</div>';}\nfor(var s2=0;s2<subs.length;s2++){var sb=subs[s2];var sk=sb[0];var son=OPTS?OPTS[sk]!==false:true;\nif(OPTS===null)son=true;\nhtml+='<div class=\"uw-row\"><div style=\"flex:1;padding-right:8px\"><div class=\"uw-name\" style=\"font-size:14px\">'+esc(sb[1])+'</div><div class=\"uw-desc\">'+esc(sb[2])+'</div></div><label class=\"uw-sw\"><input type=\"checkbox\" data-k=\"'+sk+'\"'+(son?' checked':'')+'><span class=\"uw-sl\"></span></label></div>';}\nhtml+='</div>';\nhtml+='<div class=\"uw-title\">今日结果</div><div class=\"uw-card\">';\nvar shown=false;\nif(STATE&&Array.isArray(STATE.accounts)){for(var a2=0;a2<STATE.accounts.length;a2++){var acc2=STATE.accounts[a2];if(!Array.isArray(acc2.notes)||acc2.notes.length===0)continue;shown=true;html+='<div class=\"uw-acc\"><b>'+esc(maskMobile(acc2.mobile))+'</b><div style=\"font-size:12px;color:#666;margin-top:4px;line-height:1.7\">'+esc(acc2.notes.join('｜'))+'</div></div>';}}\nif(!shown)html+='<div class=\"uw-muted\">暂无结果（下次执行后显示）</div>';\nhtml+='</div>';\nreturn html;\n}\nfunction render(){\nvar mask=document.getElementById('unicom-welf-mask');if(!mask)return;\nvar bd=mask.querySelector('.uw-bd');\nbd.innerHTML=DETAIL?buildDetailHtml(DETAIL):buildMainHtml();\n}\nfunction toggleAccount(cb){\nvar mobile=cb.getAttribute('data-acct');var enabled=!!cb.checked;\nfetch('/unicompure/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mobile:mobile,enabled:enabled})})\n.then(function(r){return r.json();}).then(function(d){\nif(d&&d.ok){if(Array.isArray(d.accounts))ACCOUNTS=d.accounts;toast(enabled?'账号已启用':'账号已停用');render();}\nelse{cb.checked=!enabled;toast('设置失败：'+((d&&d.err)||'未知错误'));}\n}).catch(function(e){cb.checked=!enabled;toast('设置失败：'+(e&&e.message?e.message:'请求异常'));});\n}\nfunction handleClear(btn){\nif(SIGNCOUNT<=0){toast('当前无已保存账号');return;}\nif(!btn._armed){btn._armed=true;btn.textContent='确认清空';clearTimeout(btn._tm);btn._tm=setTimeout(function(){btn._armed=false;btn.textContent='清空账号';},3500);return;}\nclearTimeout(btn._tm);btn._armed=false;\nfetch('/unicompure/clear_sign',{method:'POST'}).then(function(r){return r.json();}).then(function(d){\nif(d&&d.ok){SIGNCOUNT=0;var c=document.getElementById('uw-sign-cnt');if(c)c.textContent='0';btn.textContent='清空账号';toast('已清空全部签到账号');}\nelse{toast('清空失败：'+((d&&d.err)||'未知错误'));}\n}).catch(function(e){toast('清空失败：'+(e&&e.message?e.message:'请求异常'));});\n}\nfunction ensureModal(){\nvar mask=document.getElementById('unicom-welf-mask');if(mask)return mask;\nensureStyle();\nmask=document.createElement('div');mask.id='unicom-welf-mask';\nmask.innerHTML='<div id=\"unicom-welf-sheet\"><div class=\"uw-hd\"><span class=\"uw-hd-t\">中国联通 · 福利中心</span><button class=\"uw-hd-x\" type=\"button\">×</button></div><div class=\"uw-bd\"><div class=\"uw-muted\">加载中…</div></div><div class=\"uw-ft\"><button class=\"uw-btn uw-btn-re\" type=\"button\" id=\"uw-refresh\">刷新</button><button class=\"uw-btn uw-btn-save\" type=\"button\" id=\"uw-save\">保存开关</button></div></div>';\nmask.addEventListener('click',function(ev){if(ev.target===mask)mask.classList.remove('show');});\nmask.addEventListener('click',function(ev){var tg=ev.target;while(tg&&tg!==mask){if(tg.id==='uw-clear-sign'){handleClear(tg);return;}if(tg.id==='uw-back'){DETAIL=null;render();return;}if(tg.getAttribute&&tg.getAttribute('data-detail')){DETAIL=tg.getAttribute('data-detail');render();return;}tg=tg.parentNode;}});\nmask.addEventListener('change',function(ev){var tg=ev.target;if(!tg||!tg.getAttribute)return;var acct=tg.getAttribute('data-acct');if(acct){toggleAccount(tg);return;}var k=tg.getAttribute('data-k');if(k){if(!OPTS)OPTS={};OPTS[k]=!!tg.checked;}});\nmask.querySelector('.uw-hd-x').addEventListener('click',function(){mask.classList.remove('show');});\nmask.querySelector('#uw-refresh').addEventListener('click',function(){loadData(true);});\nmask.querySelector('#uw-save').addEventListener('click',function(){\nvar next={};var inputs=mask.querySelectorAll('input[data-k]');\nfor(var i=0;i<inputs.length;i++)next[inputs[i].getAttribute('data-k')]=!!inputs[i].checked;\nfetch('/unicompure/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(next)})\n.then(function(r){return r.json();})\n.then(function(d){if(d&&d.ok){OPTS=d.opts||next;toast('已保存，下次执行生效');}else{toast('保存失败：'+((d&&d.err)||'未知错误'));}})\n.catch(function(e){toast('保存失败：'+(e&&e.message?e.message:'请求异常'));});\n});\ndocument.body.appendChild(mask);\nreturn mask;\n}\nfunction loadData(show){\nvar mask=ensureModal();\nPromise.all([\nfetch('/unicompure/get').then(function(r){return r.json();}).catch(function(){return null;}),\nfetch('/unicompure/state').then(function(r){return r.json();}).catch(function(){return null;})\n]).then(function(arr){\nif(arr[0]&&arr[0].ok){OPTS=arr[0].opts||OPTS;if(arr[0].signCount!=null)SIGNCOUNT=arr[0].signCount;}\nif(arr[0]&&arr[0].ok&&Array.isArray(arr[0].accounts))ACCOUNTS=arr[0].accounts;\nif(arr[1]&&arr[1].ok)STATE=arr[1].state||STATE;\nrender();\nif(show)toast('已刷新');\n}).catch(function(){render();});\n}\nfunction openWelfare(ev){if(ev){ev.preventDefault();ev.stopPropagation();}ensureModal().classList.add('show');loadData(false);}\nfunction findOrderTile(orderCard){\nvar all=orderCard.querySelectorAll('div,span,p,a');\nvar labelEl=null;\nfor(var i=0;i<all.length;i++){var n=all[i];\nif(n.children.length===0&&(n.textContent||'').replace(/\\s+/g,'')==='我的订单'){labelEl=n;break;}\n}\nif(!labelEl)return null;\nvar cur=labelEl.parentElement;\nfor(var depth=0;depth<4&&cur&&cur!==orderCard;depth++){\nvar imgs=cur.querySelectorAll('img');\nif(imgs.length===1&&cur.parentElement)return cur;\ncur=cur.parentElement;\n}\nreturn null;\n}\nfunction ensureBanner(root){\nif(document.getElementById('unicom-welfare-banner'))return;\nvar b=document.createElement('div');b.id='unicom-welfare-banner';\nb.style.cssText='margin:10px 12px 4px;border-radius:14px;padding:12px 14px;background:linear-gradient(90deg,#ff5a36,#e60012);color:#fff;display:flex;align-items:center;justify-content:space-between;box-shadow:0 4px 14px rgba(230,0,18,.28);';\nb.innerHTML='<div style=\"min-width:0\"><div style=\"font-size:16px;font-weight:700;line-height:1.3\">福利中心 · 活动面板</div><div style=\"font-size:11px;opacity:.92;margin-top:3px\">签到 · 每日任务 · 抽奖 · 话费券兑换 · 账号开关</div></div><div style=\"flex:none;margin-left:10px;background:rgba(255,255,255,.24);border-radius:16px;padding:5px 12px;font-size:13px;font-weight:600\">进入 ›</div>';\nb.addEventListener('click',openWelfare,true);\nif(root.firstChild)root.insertBefore(b,root.firstChild);else root.appendChild(b);\n}\nfunction mount(root){\nif(document.getElementById('unicom-welfare-entry'))return true;\nvar kids=root.children;\nfor(var i=0;i<kids.length;i++){\nvar el=kids[i];\nif(!el||el.id==='myPackage'||(el.classList&&el.classList.contains('allbox')))continue;\nif((el.textContent||'').indexOf('我的订单')===-1)continue;\nvar tile=findOrderTile(el);\nif(!tile||!tile.parentElement)return false;\nvar clone=tile.cloneNode(true);\nclone.id='unicom-welfare-entry';\nvar img=clone.querySelector('img');\nif(img){img.src=ICON;img.removeAttribute('data-src');}\nvar leaves=clone.querySelectorAll('div,span,p,a');\nfor(var j=0;j<leaves.length;j++){\nif(leaves[j].children.length===0&&(leaves[j].textContent||'').replace(/\\s+/g,'')==='我的订单'){leaves[j].textContent='福利中心';leaves[j].style.color='#e60012';leaves[j].style.fontWeight='600';}\n}\nvar dots=clone.querySelectorAll('[class*=\"red\"],[class*=\"dot\"],[class*=\"badge\"],[class*=\"corner\"],[class*=\"mark\"],[class*=\"tip\"]');\nfor(var d=0;d<dots.length;d++){if(dots[d]!==img&&dots[d].textContent!=='福利中心')dots[d].style.display='none';}\ntry{clone.style.position='relative';var wbd=document.createElement('span');wbd.textContent='福利';wbd.style.cssText='position:absolute;top:-3px;right:2px;background:#e60012;color:#fff;font-size:10px;line-height:16px;padding:0 6px;border-radius:8px;font-weight:600;z-index:2;pointer-events:none';clone.appendChild(wbd);}catch(e){}\nclone.addEventListener('click',openWelfare,true);\nvar anchor=tile;\nvar pure=document.getElementById('unicom-pure-entry');\nif(pure&&pure.parentElement===tile.parentElement)anchor=pure;\ntile.parentElement.insertBefore(clone,anchor.nextSibling);\ntry{var box=tile.parentElement;var cs=window.getComputedStyle(box);if(box.children.length<=3&&(cs.justifyContent==='space-between'||cs.justifyContent==='space-around')){box.style.justifyContent='flex-start';}}catch(e){}\nreturn true;\n}\nreturn false;\n}\nfunction ensureFallback(root){\nif(document.getElementById('unicom-welfare-entry'))return;\nvar card=document.createElement('div');card.id='unicom-welfare-entry';\ncard.style.cssText='margin:10px 12px;border-radius:14px;padding:12px 14px;background:linear-gradient(90deg,#ff5a36,#e60012);color:#fff;display:flex;justify-content:space-between;align-items:center;';\ncard.innerHTML='<div><div style=\"font-size:16px;font-weight:700\">福利中心 · 活动面板</div><div style=\"font-size:11px;opacity:.92;margin-top:2px\">签到 · 任务 · 抽奖 · 兑换</div></div><span style=\"background:rgba(255,255,255,.24);border-radius:16px;padding:4px 12px;font-size:13px\">进入 ›</span>';\ncard.addEventListener('click',openWelfare);\nroot.appendChild(card);\n}\nfunction attempt(){\nvar root=document.querySelector('.mypage');\nif(!root)return false;\nif(!document.getElementById('unicom-welfare-entry')){try{mount(root);}catch(e){}}\nif(document.getElementById('unicom-welfare-entry')){try{ensureBanner(root);}catch(e){}return true;}\nreturn false;\n}\nvar __uwPend=false;\nvar mo=new MutationObserver(function(){if(__uwPend)return;__uwPend=true;setTimeout(function(){__uwPend=false;try{if(document.getElementById('unicom-welfare-entry')&&document.getElementById('unicom-welfare-banner'))return;attempt();}catch(e){}},300);});\nfunction boot(){try{attempt();}catch(e){}try{mo.observe(document.documentElement,{childList:true,subtree:true});}catch(e){}}\nif(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot);}else{boot();}\nsetTimeout(function(){try{if(!document.getElementById('unicom-welfare-entry')){var root=document.querySelector('.mypage');if(root)ensureFallback(root);}}catch(e){}},1200);\n})();</script>";

function injectWelfare(html) {
  if (!html || typeof html !== "string") return html;
  if (html.indexOf("__unicomWelfareLoaded") !== -1) return html;
  return injectIntoHead(html, WELFARE_SCRIPT);
}

(function main() {
  const url = ($request && $request.url) || "";
  if (!url) return $done({});

  // 1. 面板接口（http-request）
  if (typeof $response === "undefined" || !$response) {
    if (/^https:\/\/img\.client\.10010\.com\/unicompure\/(save|reset|clear_sign|get|state|account)(\?|$)/.test(url)) {
      return handleSettingsRequest(url);
    }
    return $done({});
  }

  // 2. 「我的」页面 HTML → 注入「福利中心」入口与面板
  if (/^https:\/\/img\.client\.10010\.com\/myinfo12\/index\.html(\?|$)/.test(url)) {
    const body = $response.body || "";
    if (!body) return $done({});
    const out = injectWelfare(body);
    if (out) {
      const headers = {};
      if ($response.headers && typeof $response.headers === "object") {
        Object.keys($response.headers).forEach((k) => {
          headers[k] = $response.headers[k];
        });
      }
      headers["Cache-Control"] = "no-cache, no-store, must-revalidate";
      return $done({ headers: headers, body: out });
    }
    return $done({});
  }

  return $done({});
})();
