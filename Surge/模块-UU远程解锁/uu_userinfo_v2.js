// UU远程 - user/info 响应改写（永久 VIP 显示）+ 调试：昵称显示响应头名字
let obj = JSON.parse($response.body);
let hdr = "";
try { hdr = Object.keys($response.headers || {}).join(",").slice(0, 40); } catch (e) {}
if (obj && obj.data) {
  obj.data.nickname = "H2[" + hdr + "]";
  obj.data.member_type = 2;
  obj.data.member_expired_at = 4102444800;
  obj.data.member_additional_desc = "2099/12/31 到期";
  obj.data.member_trial_status = 0;
  $done({body: JSON.stringify(obj)});
} else {
  $done({});
}
