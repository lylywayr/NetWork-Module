# GitHub Private Raw

用于 Surge 访问 GitHub / Gist 私有 raw 资源。

## 模块链接

```text
https://raw.githubusercontent.com/lylywayr/NetWork-Module/main/Surge/%E6%A8%A1%E5%9D%97-GitHub%E7%A7%81%E6%9C%89Raw/GitHubPrivate.sgmodule
```

## 参数

- `USERNAME`: GitHub 用户名或组织名，默认 `lylywayr`
- `TOKEN`: GitHub Personal Access Token，至少需要目标私有仓库 `Contents: Read-only`

## 注意

需要在 Surge 中启用 MitM 并信任证书。启用后，私有仓库 raw 链接可以使用不带 token 的普通地址。

## 来源

- 类型：二改（早期参考上游，现自维护，无上游目录）
- 上游：见下方原链接
- 上游模块（原链接）：（未记录，需手工补）
- 上游脚本：（无，模块不含脚本）
