// Khung phim YouTube trong Rạp phim. Trang của ứng dụng mở bằng file:// nên không có địa chỉ gửi kèm, YouTube báo lỗi 153;
// YouTube yêu cầu ứng dụng máy tính tự giới thiệu bằng Referer, nên chỉ với khung nhúng này ta gửi địa chỉ dự án.
const APP = 'https://github.com/xonpro147z/IT-Lab', HOST = 'https://www.youtube-nocookie.com/';
const isEmbed = (url) => String(url).startsWith(HOST + 'embed/');
function attach(session, urls = [HOST + 'embed/*']) { session.webRequest.onBeforeSendHeaders({ urls }, (d, cb) => { const h = { ...d.requestHeaders }; if (!h.Referer && !h.referer) h.Referer = APP; cb({ requestHeaders: h }); }); }
// khung con nằm trong khung YouTube (quảng cáo…): chỉ chặn, không được mở trình duyệt ngoài trên máy học sinh
const inEmbed = (f) => { for (let n = 0; f && n < 6; f = f.parent, n++) if (isEmbed(f.url)) return true; return false; };
module.exports = { isEmbed, inEmbed, attach };
