// Cấu hình đóng gói bản Giáo viên: dùng chung mọi thứ với bản học sinh, chỉ khác tên, biểu tượng, tên tệp cài
// và thư mục ra (để hai bản không ghi đè nhau khi GitHub đính kèm vào cùng một Release).
const base = require('../package.json').build;
const N = 'IT-Island-GiaoVien-${version}';
module.exports = {
  ...base,
  // bản Giáo viên không mở Phòng lập trình C++/Python, Scratch: bỏ trình biên dịch & thư viện của học sinh (~200 MB chưa nén) cho bộ cài nhẹ hơn
  files: [...base.files, '!src/vendor/clang/**', '!src/vendor/scratch/**', '!src/vendor/pyodide/**', '!src/vendor/monaco/**', '!src/vendor/wasi-shim/**'],
  appId: 'vn.tinhoclab.teacher',
  productName: 'IT Island GiaoVien',
  extraMetadata: { thlRole: 'teacher', name: 'itisland-giaovien' }, // tên gói .deb riêng: cài cùng bản HS không đè nhau
  directories: { ...base.directories, output: 'dist-teacher' },
  // kênh cập nhật riêng: sinh teacher.yml / teacher-linux.yml… (bản HS dùng latest*.yml) – updater.js đặt autoUpdater.channel = 'teacher'
  publish: base.publish.map((x) => ({ ...x, channel: 'teacher' })),
  win: { ...base.win, icon: 'build/icon-teacher.png', artifactName: N + '-Setup.${ext}' },
  portable: { artifactName: N + '-Portable.exe' },
  nsis: { ...base.nsis, shortcutName: 'IT Island Giáo viên' },
  mac: { ...base.mac, icon: 'build/icon-teacher.png', artifactName: N + '-${arch}.${ext}' },
  linux: { ...base.linux, icon: 'build/icons-teacher', artifactName: N + '-${arch}.${ext}', executableName: 'itisland-giaovien',
    // StartupWMClass phải trùng app.setName() trong main.js để Dock/Taskbar hiện đúng logo
    desktop: { ...base.linux.desktop, Name: 'IT Island Giáo viên', StartupWMClass: 'IT Island Giáo viên' } },
};
