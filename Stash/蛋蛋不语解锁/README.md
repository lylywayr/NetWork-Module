# 蛋蛋不语解锁

## 说明
蛋蛋不语 VIP 解锁：改写后端 profiles 响应，注入 vip_status / vip_level / vip_expire_at。同时覆盖旧接口 38.76.202.248:8000 与新接口 supabase.opengl.top

## 文件
- `蛋蛋不语解锁.stoverride` — Stash 覆写模块入口

## 安装
- Stash → 覆写 → 导入 [Stash/蛋蛋不语解锁/蛋蛋不语解锁.stoverride](https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E8%9B%8B%E8%9B%8B%E4%B8%8D%E8%AF%AD%E8%A7%A3%E9%94%81/%E8%9B%8B%E8%9B%8B%E4%B8%8D%E8%AF%AD%E8%A7%A3%E9%94%81.stoverride)

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Stash/%E8%9B%8B%E8%9B%8B%E4%B8%8D%E8%AF%AD%E8%A7%A3%E9%94%81/%E8%9B%8B%E8%9B%8B%E4%B8%8D%E8%AF%AD%E8%A7%A3%E9%94%81.stoverride
```

## 来源
- 类型：二改（由本仓 `Surge/模块-蛋蛋不语解锁/` 适配为 Stash 覆写；上游信息、脚本出处与许可证见该目录 README）
- 对应 Surge 模块：`Surge/模块-蛋蛋不语解锁/`

## 维护记录
- 2027-01-01：由同名 Surge 模块适配为 Stash 覆写（`.stoverride`）：`[Script]`→`http.script`/`cron.script` + `script-providers`，`[MITM]`→`http.mitm`，`[URL Rewrite]`→`http.url-rewrite`，`[Body Rewrite]`→`http.body-rewrite`，`[Map Local]`→`http.mock`，`[Rule]`/`[Host]` 原样；脚本已复制到本目录。
