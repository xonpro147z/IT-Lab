// Gọi Google Gemini cho mọi việc nhờ AI của thầy cô. Mô hình quá tải (5xx) hay hết lượt (429) thì chuyển sang mô hình khác, hết vòng thì chờ rồi thử lại một vòng nữa.
const MODELS = ['gemini-flash-latest', 'gemini-3.5-flash', 'gemini-flash-lite-latest', 'gemini-2.5-flash']; // tên đổi theo thời gian: mô hình không còn (404) thì bỏ qua
async function gemini(key, prompt, wait = 5000) {
  let busy = false, quota = false, last = '';
  for (let round = 0; round < 2; round++) {
    if (round) { if (!busy) break; await new Promise((r) => setTimeout(r, wait)); }
    for (const model of MODELS) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': String(key).trim() }, body: JSON.stringify({ contents: [{ parts: [{ text: String(prompt).slice(0, 60000) }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.4 } }), signal: AbortSignal.timeout(90000) });
        const j = await r.json().catch(() => ({}));
        if (r.status === 400 || r.status === 403) return { ok: false, msg: 'Khoá Gemini không hợp lệ hoặc chưa bật quyền.' };
        if (r.status >= 500) { busy = true; continue; }
        if (r.status === 429) { quota = true; continue; }
        if (!r.ok) { last = j.error?.message || 'Lỗi ' + r.status; if (r.status === 404) continue; return { ok: false, msg: last }; }
        const text = (j.candidates?.[0]?.content?.parts || []).map((x) => x.text || '').join('');
        return text ? { ok: true, text } : { ok: false, msg: 'AI không trả lời (có thể nội dung bị chặn). Thử lại.' };
      } catch (e) { return { ok: false, msg: /timeout|abort/i.test(String(e)) ? 'AI phản hồi quá lâu – thử lại.' : 'Không kết nối được Internet.' }; }
    }
  }
  return { ok: false, msg: busy ? 'Máy chủ Gemini của Google đang quá tải. Thầy cô thử lại sau vài phút nhé.' : quota ? 'Đã hết lượt dùng AI miễn phí lúc này – thử lại sau ít phút.' : last };
}
module.exports = { gemini, MODELS };
