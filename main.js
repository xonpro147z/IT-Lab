// TinHocLab – Phần mềm thực hành Tin học
// Tiến trình chính của Electron
const { app, BrowserWindow, ipcMain, dialog, Menu, shell, screen } = require('electron');
const path = require('path');
const yt = require('./yt-embed');
const fs = require('fs');

// Hai phần mềm cùng mã nguồn: TinHocLab (học sinh, có Đảo IC3) và TinHocLab Giáo viên (bản build đặt thlRole=teacher)
const TEACHER = (process.env.THL_ROLE || require('./package.json').thlRole) === 'teacher';
const HOME = TEACHER ? path.join(__dirname, 'src', 'ic3', 'teacher.html') : path.join(__dirname, 'src', 'index.html');
// 1.48 đổi tên thành IT Island nhưng giữ nguyên thư mục dữ liệu cũ (không mất đề, điểm, tài khoản)
if (!TEACHER) { app.setName('IT Island'); app.setPath('userData', path.join(app.getPath('appData'), 'TinHocLab')); }
if (TEACHER) {
  app.setName('IT Island Giáo viên');
  app.setPath('userData', path.join(app.getPath('appData'), 'TinHocLab Giáo viên'));
  // lần đầu mở bản Giáo viên: mang theo dữ liệu giáo viên đã có trong bản TinHocLab cũ (đề, kết quả, tài khoản, mật khẩu)
  const from = path.join(app.getPath('appData'), 'TinHocLab', 'ic3'), to = path.join(app.getPath('userData'), 'ic3');
  try { if (!fs.existsSync(to) && fs.existsSync(path.join(from, 'teacher.json'))) fs.cpSync(from, to, { recursive: true }); } catch (e) { console.error('Không chép được dữ liệu giáo viên cũ:', e); }
}
// Laptop hai card: xin card rời như các trò chơi khác; driver cũ nằm trong danh sách chặn của Chromium vẫn được dùng card thay vì vẽ bằng CPU.
// Nếu card lỗi giữa chừng thì lần mở sau quay về chế độ mặc định an toàn (tệp gpu-safe ghi phiên bản, bản mới sẽ thử lại).
const GPU_SAFE = path.join(app.getPath('userData'), 'gpu-safe');
let gpuSafe = false; try { gpuSafe = fs.readFileSync(GPU_SAFE, 'utf8') === app.getVersion(); } catch {}
if (!gpuSafe) { app.commandLine.appendSwitch('force_high_performance_gpu'); app.commandLine.appendSwitch('ignore-gpu-blocklist'); }
app.on('child-process-gone', (_e, d) => { if (d.type === 'GPU' && d.reason !== 'clean-exit' && d.reason !== 'killed') { try { fs.writeFileSync(GPU_SAFE, app.getVersion()); } catch {} } });
let win;
let kbCapture = false, lastAltF4 = 0, lastCloseTry = 0;
function setCapture(on) { kbCapture = !!on; if (win && !win.isDestroyed()) win.webContents.setIgnoreMenuShortcuts(kbCapture); }
ipcMain.on('kb:capture', (_e, on) => setCapture(on));

// Màn hình phòng máy đủ cỡ: giao diện thiết kế cho khoảng 1280×740. Cửa sổ nhỏ hơn thì thu nhỏ đều cả trang (như Ctrl −)
// để mọi cửa sổ, hộp thoại vẫn nằm gọn trong màn hình; lớn hơn thì giữ 100%.
const BASE_W = 1280, BASE_H = 740;
const fitZoom = (w) => { if (!w || w.isDestroyed()) return; const [cw, ch] = w.getContentSize(); const f = Math.max(0.6, Math.min(1, cw / BASE_W, ch / BASE_H)); if (Math.abs(w.webContents.getZoomFactor() - f) > 0.01) w.webContents.setZoomFactor(Math.round(f * 100) / 100); };
function createWindow() {
  const wa = screen.getPrimaryDisplay().workAreaSize; // vùng màn hình trừ thanh tác vụ
  win = new BrowserWindow({
    width: Math.min(1366, wa.width),
    height: Math.min(820, wa.height),
    minWidth: Math.min(800, wa.width), // trước đây tối thiểu 1100×680: màn nhỏ bị tràn khỏi màn hình
    minHeight: Math.min(520, wa.height),
    title: TEACHER ? 'IT Island Giáo viên' : 'IT Island – Thực hành Tin học',
    icon: path.join(__dirname, 'build', TEACHER ? 'icon-teacher.png' : 'icon.png'),
    backgroundColor: '#f3f2f1',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  if (wa.width < 1366 || wa.height < 820) win.maximize(); // màn nhỏ: mở toàn bộ vùng làm việc
  yt.attach(win.webContents.session);
  win.loadFile(HOME);
  let zt; win.on('resize', () => { clearTimeout(zt); zt = setTimeout(() => fitZoom(win), 120); });
  win.webContents.on('did-finish-load', () => fitZoom(win));
  // Phòng luyện phím tắt: tạm bỏ phím tắt của menu, chặn Alt+F4 đóng ứng dụng
  win.webContents.on('before-input-event', (e, input) => {
    if (!kbCapture || input.type !== 'keyDown') return;
    if (input.alt && input.key === 'F4') { lastAltF4 = Date.now(); e.preventDefault(); win.webContents.send('kb:combo', 'Alt+F4'); }
  });
  win.on('close', (e) => {
    if (!kbCapture) return;
    const now = Date.now();
    if (now - lastAltF4 < 1500) { e.preventDefault(); return; }
    // Trên Linux/macOS, Alt+F4 có thể bị hệ điều hành bắt trước: chặn lần đầu, lần thứ hai mới thoát
    if (now - lastCloseTry > 4000) { lastCloseTry = now; e.preventDefault(); win.webContents.send('kb:combo', 'Alt+F4'); win.webContents.send('kb:closeWarn'); }
  });
  win.webContents.on('did-start-navigation', (_e, _url, _inPlace, isMain) => { if (isMain) setCapture(false); });
  // Liên kết web (http/https) luôn mở bằng trình duyệt hệ thống, không mở trong cửa sổ ứng dụng
  win.webContents.on('will-navigate', (e, url) => { if (/^https?:/.test(url)) { e.preventDefault(); shell.openExternal(url); } });
  win.webContents.on('will-frame-navigate', (e) => { if (!e.isMainFrame && yt.isEmbed(e.url)) return; if (!e.isMainFrame && yt.inEmbed(e.frame)) return e.preventDefault(); if (/^https?:/.test(e.url)) { e.preventDefault(); shell.openExternal(e.url); } });
  // Mở liên kết ngoài bằng trình duyệt hệ thống
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

const menuTemplate = [
  ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
  {
    label: 'Tệp',
    submenu: [
      { label: 'Về màn hình chính', accelerator: 'CmdOrCtrl+H', click: () => win && win.loadFile(HOME) },
      { label: 'Kiểm tra cập nhật…', click: () => require('./updater').checkAll(true) },
      { type: 'separator' },
      process.platform === 'darwin' ? { role: 'close', label: 'Đóng' } : { role: 'quit', label: 'Thoát' },
    ],
  },
  {
    label: 'Sửa',
    submenu: [
      { role: 'undo', label: 'Hoàn tác' }, { role: 'redo', label: 'Làm lại' }, { type: 'separator' },
      { role: 'cut', label: 'Cắt' }, { role: 'copy', label: 'Sao chép' }, { role: 'paste', label: 'Dán' },
      { role: 'selectAll', label: 'Chọn tất cả' },
    ],
  },
  {
    label: 'Xem',
    submenu: [
      { role: 'reload', label: 'Tải lại' },
      { role: 'toggleDevTools', label: 'Công cụ phát triển' },
      { type: 'separator' },
      { role: 'resetZoom', label: 'Cỡ thật' }, { role: 'zoomIn', label: 'Phóng to' }, { role: 'zoomOut', label: 'Thu nhỏ' },
      { type: 'separator' },
      { role: 'togglefullscreen', label: 'Toàn màn hình' },
    ],
  },
];

app.whenReady().then(() => {
  // macOS: giữ phím chữ (A, S, E…) sẽ hiện bảng chọn dấu và ngừng lặp phím → nhân vật trong Đảo bị khựng. Tắt riêng cho app này.
  if (process.platform === 'darwin') try { require('electron').systemPreferences.setUserDefault('ApplePressAndHoldEnabled', 'boolean', false); } catch {}
  Menu.setApplicationMenu(Menu.buildFromTemplate(menuTemplate));
  createWindow();
  require('./updater').init();
  require('./ic3main').init({ teacher: TEACHER });
  // Thư viện linh kiện BuildCores OpenDB (dữ liệu xử lý ở đây, giao diện chỉ nhận từng trang kết quả)
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

let flushed = false;
app.on('before-quit', (e) => { const p = TEACHER && !flushed && require('./ic3main').flush(); if (!p) return; e.preventDefault(); p.finally(() => { flushed = true; app.quit(); }); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

// ===== Lưu / mở tệp bài làm =====
ipcMain.handle('file:save', async (_e, { defaultName, filters, content, encoding }) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: defaultName, filters });
  if (r.canceled || !r.filePath) return { ok: false };
  if (encoding === 'base64') fs.writeFileSync(r.filePath, Buffer.from(content, 'base64'));
  else fs.writeFileSync(r.filePath, content, 'utf8');
  return { ok: true, path: r.filePath };
});

ipcMain.handle('file:open', async (_e, { filters }) => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters });
  if (r.canceled || !r.filePaths.length) return { ok: false };
  const p = r.filePaths[0];
  return { ok: true, path: p, content: fs.readFileSync(p, 'utf8') };
});

ipcMain.handle('file:openImage', async () => {
  const r = await dialog.showOpenDialog(win, {
    properties: ['openFile'],
    filters: [{ name: 'Hình ảnh', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'] }],
  });
  if (r.canceled || !r.filePaths.length) return { ok: false };
  const p = r.filePaths[0];
  const ext = path.extname(p).slice(1).toLowerCase().replace('jpg', 'jpeg');
  return { ok: true, dataUrl: `data:image/${ext};base64,${fs.readFileSync(p).toString('base64')}` };
});

ipcMain.handle('app:version', () => app.getVersion());

// ===== Video / audio cho PowerPoint =====
const MEDIA = { mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', m4v: 'video/mp4', ogv: 'video/ogg', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', ogg: 'audio/ogg' };
const mediaMime = (p) => MEDIA[path.extname(p).slice(1).toLowerCase()];
ipcMain.handle('file:openMedia', async (_e, kind) => {
  const exts = kind === 'audio' ? ['mp3', 'wav', 'm4a', 'ogg'] : ['mp4', 'webm', 'mov', 'm4v', 'ogv'];
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: kind === 'audio' ? 'Audio Files' : 'Video Files', extensions: exts }] });
  if (r.canceled || !r.filePaths.length) return { ok: false };
  const p = r.filePaths[0];
  if (fs.statSync(p).size > 300 * 1024 * 1024) return { ok: false, error: 'too big' };
  return { ok: true, path: p, name: path.basename(p), mime: mediaMime(p), data: fs.readFileSync(p) };
});
ipcMain.handle('file:readMedia', async (_e, p) => {
  try { if (!mediaMime(p) || !fs.existsSync(p)) return { ok: false }; return { ok: true, mime: mediaMime(p), data: fs.readFileSync(p) }; } catch { return { ok: false }; }
});
