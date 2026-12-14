// Lọc từ ngữ xấu trong chữ học sinh tự gõ mà bạn khác nhìn thấy (tên thú cưng…). Chat trên đảo chỉ là câu có sẵn nên không cần lọc.
// So khớp sau khi bỏ dấu, bỏ ký tự chen giữa ("đ.m", "d m"), không phân biệt hoa thường.
const BAD = ['dm', 'dmm', 'dcm', 'dkm', 'vl', 'vcl', 'vkl', 'vclm', 'cl', 'clm', 'deo', 'dit', 'ditme', 'dime', 'lon', 'cac', 'buoi', 'di~', 'du', 'duma', 'dume', 'occho', 'thangngu', 'conngu', 'oc cho', 'fuck', 'fck', 'shit', 'bitch', 'dick', 'pussy', 'sex', 'cmm', 'ccmm', 'clgt', 'loz', 'cc'];
const BADV = ['đm', 'đmm', 'đcm', 'đkm', 'đéo', 'địt', 'lồn', 'cặc', 'buồi', 'đĩ', 'đụ', 'đụ má', 'đù', 'óc chó', 'thằng ngu', 'con ngu', 'mẹ mày', 'má mày', 'loz'];
const fold = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
const strict = new Set(BAD.filter((w) => w.length >= 3 && !['lon', 'cac', 'deo', 'dit', 'buoi', 'dime', 'occho', 'oc cho', 'sex'].includes(w)));
export function isBad(text) {
  const raw = String(text || '').toLowerCase(), f = fold(raw), squash = f.replace(/[^a-z0-9]/g, '');
  if (BADV.some((w) => new RegExp(`(^|[^\\p{L}])${w}($|[^\\p{L}])`, 'u').test(raw))) return true;           // có dấu, đúng từ
  const words = f.split(/[^a-z0-9~]+/).filter(Boolean);
  if (words.some((w) => BAD.includes(w) && !['lon', 'cac', 'deo', 'dit', 'buoi', 'du', 'cl', 'cc', 'di~'].includes(w))) return true; // viết tắt đứng riêng (dm, vcl…)
  return [...strict].some((w) => squash.includes(w.replace(/\s/g, '')));                                         // cố chen ký tự: "đ.m.m", "v c l"
}
export const clean = (text, fallback = '') => (isBad(text) ? fallback : text);
