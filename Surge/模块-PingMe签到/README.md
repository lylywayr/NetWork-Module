
## 来源

- 类型：二改
- 上游只有脚本，模块本体（Host / MITM / 参数 / 面板）为本仓实现
- 上游脚本：
  - `ZenmoFeiShi/Qx` → `PingMe.js`（原作者「怎么肥事」）
  - `fmz200/wool_scripts` → `Scripts/PingMe/PingMeSignin.js`（奶思改版，多客户端适配）
- 本仓 `PingMeSignin.js` 在此基础上改动：签到与视频奖励分步、失败原因上报、参数化时段
