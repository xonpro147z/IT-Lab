// Đăng nhập bằng Google cho ứng dụng máy tính (chuẩn "loopback + PKCE" Google dành cho app desktop):
// mở trình duyệt → người dùng chọn tài khoản Google → Google chuyển về http://127.0.0.1:<cổng>/ trên chính máy này
// → đổi mã lấy id_token → đăng nhập Firebase (signInWithIdp). Trả về một Fb đã đăng nhập bằng tài khoản Google đó.
const http = require('http');
const crypto = require('crypto');
const path = require('path');
const shell = { openExternal: (u) => require('electron').shell.openExternal(u) }; // nạp electron khi cần: test luật chạy bằng node thường
const { Fb } = require('./cloud');

const b64u = (b) => Buffer.from(b).toString('base64url');
const PAGE = (ok, msg) => `<!doctype html><meta charset="utf-8"><title>IT Island</title><body style="font-family:-apple-system,system-ui,sans-serif;display:grid;place-items:center;height:90vh;background:#f5f5f7;color:#1d1d1f"><div style="text-align:center"><div style="font-size:56px">${ok ? '✅' : '⚠️'}</div><h2>${msg}</h2><p style="color:#6e6e73">Có thể đóng tab này và quay lại IT Island.</p></div>`;
let busy = null; // chỉ một lần đăng nhập Google cùng lúc

function googleIdToken(cfg) {
  if (!cfg || !cfg.googleId) return Promise.reject(new Error('Trường chưa bật đăng nhập Google – nhờ thầy cô quản trị cài trong IT Island Giáo viên › Quản trị › Kết nối Internet.'));
  if (busy) { busy.cancel(); busy = null; }
  const verifier = b64u(crypto.randomBytes(32)), challenge = b64u(crypto.createHash('sha256').update(verifier).digest()), state = b64u(crypto.randomBytes(12));
  return new Promise((resolve, reject) => {
    let redirect = '';
    const done = (err, v) => { clearTimeout(tm); srv.close(); busy = null; err ? reject(err) : resolve(v); };
    const srv = http.createServer(async (req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      if (u.pathname !== '/') { res.writeHead(404).end(); return; }
      const code = u.searchParams.get('code'), err = u.searchParams.get('error');
      if (err || !code || u.searchParams.get('state') !== state) {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(PAGE(false, err === 'access_denied' ? 'Đã huỷ đăng nhập' : 'Đăng nhập không thành công'));
        return done(new Error(err === 'access_denied' ? 'Em đã huỷ đăng nhập Google.' : 'Đăng nhập Google không thành công.'));
      }
      try {
        const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, signal: AbortSignal.timeout(15000),
          body: new URLSearchParams({ code, client_id: cfg.googleId, client_secret: cfg.googleSecret || '', redirect_uri: redirect, grant_type: 'authorization_code', code_verifier: verifier }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.id_token) throw new Error(j.error_description || j.error || 'Google từ chối (' + r.status + ')');
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(PAGE(true, 'Đã đăng nhập Google'));
        done(null, j.id_token);
      } catch (e) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(PAGE(false, 'Đăng nhập không thành công')); done(e); }
    });
    const tm = setTimeout(() => done(new Error('Hết thời gian chờ đăng nhập Google (3 phút).')), 180000);
    busy = { cancel: () => done(new Error('Đã huỷ.')) };
    srv.on('error', (e) => done(e));
    srv.listen(0, '127.0.0.1', () => {
      redirect = `http://127.0.0.1:${srv.address().port}`;
      const q = new URLSearchParams({ client_id: cfg.googleId, redirect_uri: redirect, response_type: 'code', scope: 'openid email profile', code_challenge: challenge, code_challenge_method: 'S256', state, prompt: 'select_account' });
      shell.openExternal('https://accounts.google.com/o/oauth2/v2/auth?' + q);
    });
  });
}

// id_token Google → tài khoản Firebase (cùng dự án). Lưu phiên vào google-<uid>.json để lần sau làm mới token được.
async function googleLogin(cfg, dir) {
  const idTok = await googleIdToken(cfg);
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${encodeURIComponent(cfg.apiKey)}`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(15000),
    body: JSON.stringify({ postBody: `id_token=${idTok}&providerId=google.com`, requestUri: 'http://localhost', returnIdpCredential: true, returnSecureToken: true }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = (j.error && j.error.message) || '';
    throw new Error(/OPERATION_NOT_ALLOWED/.test(m) ? 'Firebase chưa bật đăng nhập Google (Authentication › Sign-in method › Google).' : /INVALID_IDP_RESPONSE|audience|aud/i.test(m) ? 'Firebase chưa nhận Client ID này – thêm Client ID vào mục “Safelist client IDs” của Google trong Firebase Authentication.' : 'Firebase từ chối: ' + (m || r.status));
  }
  const fb = new Fb(cfg, path.join(dir, `google-${j.localId}.json`));
  Object.assign(fb, { tok: j.idToken, refresh: j.refreshToken, uid: j.localId, exp: Date.now() + (+j.expiresIn || 3600) * 1000 }); fb.save();
  return { fb, uid: j.localId, email: String(j.email || '').toLowerCase(), name: j.displayName || j.fullName || String(j.email || '').split('@')[0], photo: j.photoUrl || '' };
}
// phiên Google đã lưu của một uid (đồng bộ tiến độ khi mở lại app, không cần đăng nhập lại)
const googleFb = (cfg, dir, uid) => new Fb(cfg, path.join(dir, `google-${uid}.json`));

module.exports = { googleLogin, googleFb };
