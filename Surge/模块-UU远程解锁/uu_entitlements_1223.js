// UU远程 - entitlements 响应改写（本地会员永久解锁）
const VIP_LIMITS = {"keymapping": {"enable": true}, "device_gamepad": {"enable": true}, "device_keyboard": {"enable": true}, "device_mouse": {"enable": true}, "second_screen": {"enable": true}, "screen_quality": {"quality": null}, "screen_refresh_rate": {"fps": null}, "screen_true_color": {"enable": true}, "screen_hdr": {"enable": true}, "screen_custom_bitrate": {"max_bitrate": 500000000}, "relay_connection": {"enable": true}, "file_transport": {"max_total_speed": null}, "port_mapping": {"max_total_speed": null}, "international_connect": {"enable": true}, "multi_window": {"enable": true}, "screen_virtual": {"enable": true}, "screen_super": {"enable": true}, "screensaver": {"allow_custom": true, "preset_ids": null}, "privacy_enhanced": {"enable": true}, "viewing_mode": {"enable": true}, "screen_wall": {"enable": true}, "clipboard_file_transport": {"max_total_speed": 80000000}, "multi_channel": {"enable": true}};

let obj = JSON.parse($response.body);
if (obj && obj.data && obj.data.features) {
  const d = obj.data;
  d.expired_at = 4102444800;
  for (const k of Object.keys(d.features)) {
    const lim = VIP_LIMITS[k] || {"enable": true};
    d.features[k].periods = [{start_time: 1797948861, end_time: 4102444800, grant_type: 1, limit: lim}];
  }
  $done({body: JSON.stringify(obj)});
} else {
  $done({});
}
