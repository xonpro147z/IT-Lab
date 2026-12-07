// Cấu hình đóng gói bản Giáo viên: dùng chung mọi thứ với bản học sinh, chỉ khác tên, biểu tượng, tên tệp cài
// và thư mục ra (để hai bản không ghi đè nhau khi GitHub đính kèm vào cùng một Release).
const base = require('../package.json').build;
const N = 'IT-Island-GiaoVien-${version}';
module.exports = {
  ...base,
  appId: 'vn.tinhoclab.teacher',
  productName: 'IT Island GiaoVien',
  extraMetadata: { thlRole: 'teacher' },
  directories: { ...base.directories, output: 'dist-teacher' },
  win: { ...base.win, icon: 'build/icon-teacher.png', artifactName: N + '-Setup.${ext}' },
  portable: { artifactName: N + '-Portable.exe' },
  nsis: { ...base.nsis, shortcutName: 'IT Island Giáo viên' },
  mac: { ...base.mac, icon: 'build/icon-teacher.png', artifactName: N + '-${arch}.${ext}' },
  linux: { ...base.linux, icon: 'build/icons-teacher', artifactName: N + '-${arch}.${ext}' },
};
