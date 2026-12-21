//2026/5/14
// Surge 适配：ly****yr（NetWork-Module）。逻辑未改（http-request 的 $done({url}) 与 QX 等价）。

const TICKET = "6AF89DA4E2103AE383549D6BB890ABE5";
let url = $request.url;
if (/[?&]ticket=/.test(url)) {
  url = url.replace(/([?&]ticket=)[^&]*/i, "$1" + TICKET);
} else {
  url += (url.indexOf("?") >= 0 ? "&" : "?") + "ticket=" + TICKET;
}
$done({ url });
