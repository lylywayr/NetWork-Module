// UU远程 - user/info 响应改写（永久 VIP 显示）
let obj = JSON.parse($response.body);
if (obj && obj.data) {
  obj.data.member_type = 2;
  obj.data.member_expired_at = 4102444800;
  obj.data.member_additional_desc = "2099/12/31 到期";
  obj.data.member_trial_status = 0;
  $done({body: JSON.stringify(obj)});
} else {
  $done({});
}
