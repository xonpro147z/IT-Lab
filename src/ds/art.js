// IT Island – logo và ảnh bìa minh hoạ (SVG tự vẽ, không dùng ảnh ngoài, không chép nhân vật có bản quyền).
// Phong cách chung: nền trời chuyển màu theo khu, khối phẳng 2 tông (sáng + bóng), điểm sáng trắng, bóng đổ elip mềm, vài chi tiết lấp lánh.
// DS.logo(size, {teacher}) · DS.cover(key) → chuỗi <svg viewBox="0 0 320 200">
(function () {
  let n = 0; const uid = (p) => `${p}${++n}`;
  const lg = (id, a, b, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const rg = (id, c, o = 0.55) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  const shadow = (cx, cy, rx, o = 0.18) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.16}" fill="#0f1a3a" opacity="${o}"/>`;
  const spark = (x, y, s, c = '#fff', o = 0.95) => `<path d="M${x} ${y - s}C${x + s * 0.18} ${y - s * 0.18} ${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y}C${x + s * 0.18} ${y + s * 0.18} ${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s}C${x - s * 0.18} ${y + s * 0.18} ${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y}C${x - s * 0.18} ${y - s * 0.18} ${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s}Z" fill="${c}" opacity="${o}"/>`;
  const dots = (id, c, o) => `<pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="${c}" opacity="${o}"/></pattern>`;
  // nền chung: trời chuyển màu + quầng sáng + lưới chấm mờ
  function scene(top, bottom, glow, inner, dotC = '#fff', dotO = 0.18) {
    const g = uid('g'), h = uid('h'), d = uid('d');
    return `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><defs>${lg(g, top, bottom)}${rg(h, glow, 0.7)}${dots(d, dotC, dotO)}</defs><rect width="320" height="200" fill="url(#${g})"/><rect width="320" height="200" fill="url(#${d})"/><circle cx="250" cy="40" r="120" fill="url(#${h})"/>${inner}</svg>`;
  }

  // ---------- LOGO: hòn đảo cây dừa (giữ từ biểu tượng cũ), vẽ phẳng để rõ ở 16–32 px ----------
  function logo(size = 40, { teacher = false } = {}) {
    const g = uid('lg'), s = uid('ls');
    const [a, b] = teacher ? ['#ff9a7a', '#ff5a6e'] : ['#55b8ff', '#4a63f5'];
    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" aria-label="IT Island"><defs>${lg(g, a, b, 1, 1)}${lg(s, '#ffe08a', '#ffad14')}</defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#${g})"/>
      <path d="M2 30 Q32 18 62 30 V2 H2Z" fill="#fff" opacity=".10"/>
      ${teacher ? '<g transform="translate(46 18)"><path d="M-11 -2 0 -7l11 5L0 3Z" fill="#1d2440"/><path d="M-6.5 .5v4.5c4 2.4 9 2.4 13 0V.5L0 3.3Z" fill="#2b3458"/><path d="M11 -2v6.5" stroke="#ffc53d" stroke-width="1.8" stroke-linecap="round"/><circle cx="11" cy="5.5" r="1.6" fill="#ffc53d"/></g>' : `<circle cx="46" cy="17" r="7.5" fill="url(#${s})"/>`}
      <path d="M2 50c6-3.2 12-3.2 18 0s12 3.2 18 0 12-3.2 18 0c2.6 1.4 4.6 2 6 2V62H2Z" fill="#fff" opacity=".28"/>
      <path d="M11 48c3-6.8 11.5-10.5 21-10.5S50 41.2 53 48Z" fill="#ffd27a"/><path d="M11 48c3-6.8 11.5-10.5 21-10.5 2 0 4 .2 5.8.6C29.4 39 20.4 42.6 16.4 48Z" fill="#fff" opacity=".35"/>
      <path d="M33 39c-.6-6.6-1.8-11.8-5.4-16.6" fill="none" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/>
      <path d="M27.6 22.4c-5-.6-9.8 1.8-11.6 6.2 3.8-2.2 7.4-3 11.6-6.2Z M27.6 22.4c-1.2-4.6.8-9.2 5.2-11-1.8 3.8-2.6 7.2-5.2 11Z M27.6 22.4c4.2-2.4 9.4-1.6 12.4 2-4.2-.6-7.8-.4-12.4-2Z M27.6 22.4c-4.4-2.8-6-7.6-4-11.8.6 4 1.8 7.4 4 11.8Z" fill="#1fb36b"/>
      <circle cx="28.6" cy="24.2" r="1.7" fill="#8a5a2b"/>
      <text x="32.5" y="46.5" text-anchor="middle" font-family="JetBrains Mono, Menlo, monospace" font-weight="800" font-size="7.5" fill="#8a5a2b">&lt;/&gt;</text>
    </svg>`;
  }

  // ---------- ẢNH BÌA ----------
  const C = {};
  // Đảo IT Island 3D: biển, đảo cát, cây dừa, toà nhà IT-Lab có ăng-ten, thuyền, mây, mặt trời
  C.island = () => { const sea = uid('s'), sand = uid('sd');
    return scene('#8fd3ff', '#e6f6ff', '#fff6c8', `<defs>${lg(sea, '#3aa6f2', '#1f6fd1')}${lg(sand, '#ffe3a6', '#f6c26b')}</defs>
      <circle cx="252" cy="44" r="22" fill="#ffd34d"/><circle cx="252" cy="44" r="30" fill="#ffd34d" opacity=".25"/>
      <g fill="#fff"><ellipse cx="70" cy="40" rx="26" ry="9"/><ellipse cx="88" cy="34" rx="16" ry="10"/><ellipse cx="190" cy="28" rx="18" ry="6" opacity=".8"/></g>
      <rect y="122" width="320" height="78" fill="url(#${sea})"/>
      <path d="M0 132c20-5 40-5 60 0s40 5 60 0 40-5 60 0 40 5 60 0 40-5 80 0" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
      <path d="M20 168c14-3 28-3 42 0M220 180c14-3 28-3 42 0M120 188c10-2 20-2 30 0" stroke="#fff" stroke-opacity=".3" stroke-width="2" fill="none" stroke-linecap="round"/>
      ${shadow(166, 150, 96, 0.22)}
      <path d="M72 146c14-26 52-40 94-40s80 14 94 40Z" fill="url(#${sand})"/><path d="M72 146c14-26 52-40 94-40 10 0 19 1 28 3-38 2-82 14-104 37Z" fill="#fff" opacity=".35"/>
      <path d="M96 134c8-8 24-12 40-12" stroke="#7fcf6a" stroke-width="10" stroke-linecap="round" fill="none" opacity=".9"/>
      <g><rect x="174" y="84" width="46" height="38" rx="5" fill="#4a63f5"/><rect x="174" y="84" width="46" height="9" rx="4" fill="#2f3fb8"/><g fill="#bfe3ff"><rect x="181" y="98" width="9" height="8" rx="1.5"/><rect x="193" y="98" width="9" height="8" rx="1.5"/><rect x="205" y="98" width="9" height="8" rx="1.5"/></g><rect x="191" y="110" width="12" height="12" rx="2" fill="#ffd27a"/><path d="M197 84V68" stroke="#2f3fb8" stroke-width="2.5" stroke-linecap="round"/><circle cx="197" cy="66" r="3.5" fill="#ff6a55"/><path d="M188 62a12 12 0 0 1 18 0M184 57a18 18 0 0 1 26 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".9"/></g>
      <path d="M128 132c2-22 6-40 18-58" stroke="#8a5a2b" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M128 132c2-22 6-40 18-58" stroke="#a8743d" stroke-width="2.5" stroke-dasharray="2 6" fill="none"/>
      <g fill="#1fb36b"><path d="M146 74c-16-10-38-8-50 6 16-3 31-1 50-6Z"/><path d="M146 74c6-17 24-27 42-23-13 6-24 13-42 23Z"/><path d="M146 74c16-4 33 3 39 19-13-6-25-9-39-19Z"/><path d="M146 74c-12-12-13-30-2-41 0 14 3 26 2 41Z"/></g>
      <g fill="#0f8a52" opacity=".55"><path d="M146 74c-16-10-38-8-50 6 18-6 32-6 50-6Z"/><path d="M146 74c16-4 33 3 39 19-14-9-26-13-39-19Z"/></g>
      <circle cx="140" cy="80" r="4" fill="#8a5a2b"/><circle cx="148" cy="82" r="4" fill="#7a4d22"/>
      <g transform="translate(250 150)"><path d="M-20 0h40l-7 9h-26Z" fill="#fff"/><path d="M-1 0V-26l15 23Z" fill="#ff6a55"/><path d="M-1 -26V0h-13Z" fill="#ffb3a6"/></g>
      ${spark(40, 96, 5)}${spark(290, 104, 4)}`); };

  // Ôn luyện IC3: cuốn sách mở, thẻ câu hỏi A–D bay ra, huy chương, tia sáng
  C.ic3 = () => { const pg = uid('p');
    return scene('#5b74ff', '#3a4fe0', '#a9b8ff', `<defs>${lg(pg, '#ffffff', '#e8ecff')}</defs>
      <g opacity=".14" fill="#fff"><path d="M160 150 60 0h40Z"/><path d="M160 150 200 0h40Z"/><path d="M160 150 300 40v30Z"/></g>
      ${shadow(160, 176, 104, 0.28)}
      <path d="M58 168c34-12 68-12 102 2 34-14 68-14 102-2V82c-34-12-68-12-102 2-34-14-68-14-102-2Z" fill="#2f3fb8"/>
      <path d="M62 160c32-11 64-11 98 2V88c-34-14-66-14-98-4Z" fill="url(#${pg})"/><path d="M258 160c-32-11-64-11-98 2V88c34-14 66-14 98-4Z" fill="url(#${pg})"/>
      <path d="M160 88v74" stroke="#c9d2ff" stroke-width="2"/>
      <g stroke="#c2ccff" stroke-width="3" stroke-linecap="round"><path d="M78 104c20-5 40-5 66 2M78 118c20-5 40-5 66 2M78 132c20-5 40-5 50 0"/><path d="M176 106c26-7 46-7 66-2M176 120c26-7 46-7 66-2"/></g>
      <g transform="translate(206 32) rotate(8)"><rect width="78" height="58" rx="10" fill="#fff"/><rect x="10" y="10" width="40" height="6" rx="3" fill="#4a63f5"/><g font-family="Inter, Arial" font-weight="800" font-size="9"><rect x="10" y="24" width="27" height="12" rx="4" fill="#e9edff"/><text x="17" y="33" fill="#4a63f5">A</text><rect x="41" y="24" width="27" height="12" rx="4" fill="#1fa463"/><text x="48" y="33" fill="#fff">B</text><rect x="10" y="40" width="27" height="12" rx="4" fill="#e9edff"/><text x="17" y="49" fill="#4a63f5">C</text><rect x="41" y="40" width="27" height="12" rx="4" fill="#e9edff"/><text x="48" y="49" fill="#4a63f5">D</text></g></g>
      <g transform="translate(34 30) rotate(-10)"><rect width="62" height="44" rx="10" fill="#fff"/><circle cx="20" cy="22" r="11" fill="#1fa463"/><path d="M14.5 22.5l4 4 7.5-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="36" y="15" width="18" height="5" rx="2.5" fill="#c2ccff"/><rect x="36" y="25" width="12" height="5" rx="2.5" fill="#c2ccff"/></g>
      <g transform="translate(160 56)"><path d="M-9 -30h18l-4 14h-10Z" fill="#ff6a55"/><circle r="16" fill="#ffc53d"/><circle r="11" fill="#ffad14"/><path d="M0 -6l1.8 3.8 4.2.6-3 2.9.7 4.1L0 3.5l-3.7 1.9.7-4.1-3-2.9 4.2-.6Z" fill="#fff"/></g>
      ${spark(120, 40, 5)}${spark(290, 120, 6)}${spark(30, 120, 4, '#ffd34d')}`); };

  // Đấu trường: bục 3 bậc, cúp vàng, dải giấy màu, đèn sân khấu
  C.arena = () => { const cup = uid('c');
    return scene('#ff8a6b', '#ff5a6e', '#ffe0a3', `<defs>${lg(cup, '#ffe17a', '#ffad14')}</defs>
      <g opacity=".18" fill="#fff"><path d="M60 0 110 200H20Z"/><path d="M260 0 300 200H210Z"/></g>
      ${shadow(160, 182, 120, 0.25)}
      <rect x="62" y="120" width="68" height="62" rx="6" fill="#e9edff"/><rect x="62" y="120" width="68" height="12" rx="6" fill="#fff"/>
      <rect x="126" y="96" width="68" height="86" rx="6" fill="#fff"/><rect x="126" y="96" width="68" height="12" rx="6" fill="#fff"/>
      <rect x="190" y="134" width="68" height="48" rx="6" fill="#dfe6ff"/><rect x="190" y="134" width="68" height="12" rx="6" fill="#f2f5ff"/>
      <g font-family="Inter, Arial" font-weight="850" text-anchor="middle"><text x="160" y="150" font-size="34" fill="#4a63f5">1</text><text x="96" y="164" font-size="26" fill="#7d8ff8">2</text><text x="224" y="172" font-size="22" fill="#9aa8ff">3</text></g>
      <g transform="translate(160 54)"><path d="M-22 -26h44v12c0 16-10 26-22 26s-22-10-22-26Z" fill="url(#${cup})"/><path d="M-22 -18h-10c0 12 8 18 14 18M22 -18h10c0 12-8 18-14 18" fill="none" stroke="#ffad14" stroke-width="5" stroke-linecap="round"/><rect x="-5" y="10" width="10" height="12" fill="#ffad14"/><rect x="-16" y="22" width="32" height="10" rx="3" fill="#b86e00"/><path d="M-12 -22h8v16c0 6-4 10-8 10Z" fill="#fff" opacity=".45"/></g>
      <g><rect x="40" y="40" width="8" height="14" rx="2" fill="#ffd34d" transform="rotate(25 44 47)"/><rect x="272" y="56" width="8" height="14" rx="2" fill="#7cc8ff" transform="rotate(-30 276 63)"/><rect x="96" y="22" width="7" height="12" rx="2" fill="#fff" transform="rotate(-15 99 28)"/><rect x="230" y="20" width="7" height="12" rx="2" fill="#5bd69a" transform="rotate(40 233 26)"/><circle cx="210" cy="84" r="4" fill="#ffd34d"/><circle cx="104" cy="80" r="3.5" fill="#7cc8ff"/><path d="M286 100c6-4 10 4 16 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M20 90c6-4 10 4 16 0" stroke="#ffd34d" stroke-width="3" fill="none" stroke-linecap="round"/></g>
      ${spark(200, 36, 6)}${spark(118, 48, 4)}`); };

  // Phòng Office: 3 cửa sổ Văn bản – Bảng tính – Trình chiếu xếp lớp, con trỏ chuột
  C.office = () => scene('#6fa8ff', '#2b6fd6', '#cfe3ff', `
      ${shadow(170, 182, 120, 0.25)}
      <g transform="translate(38 40) rotate(-6)"><rect width="128" height="96" rx="10" fill="#fff"/><rect width="128" height="18" rx="10" fill="#2b6fd6"/><rect y="10" width="128" height="8" fill="#2b6fd6"/><g fill="#d4e3fb"><rect x="14" y="30" width="70" height="7" rx="3.5" fill="#2b6fd6"/><rect x="14" y="44" width="100" height="5" rx="2.5"/><rect x="14" y="55" width="96" height="5" rx="2.5"/><rect x="14" y="66" width="100" height="5" rx="2.5"/><rect x="14" y="77" width="60" height="5" rx="2.5"/></g></g>
      <g transform="translate(150 58) rotate(4)"><rect width="134" height="100" rx="10" fill="#fff"/><rect width="134" height="18" rx="10" fill="#1f8a4c"/><rect y="10" width="134" height="8" fill="#1f8a4c"/><g stroke="#e1eee6" stroke-width="1.5"><path d="M0 36h134M0 52h134M0 68h134M0 84h134M34 18v82M68 18v82M102 18v82"/></g><g fill="#1fa463"><rect x="76" y="58" width="9" height="26" rx="2"/><rect x="88" y="46" width="9" height="38" rx="2"/><rect x="100" y="64" width="9" height="20" rx="2"/><rect x="112" y="40" width="9" height="44" rx="2" fill="#ffad14"/></g><rect x="8" y="40" width="20" height="8" rx="2" fill="#d9f3e4"/><rect x="8" y="56" width="20" height="8" rx="2" fill="#d9f3e4"/></g>
      <g transform="translate(96 108) rotate(-1)"><rect width="112" height="70" rx="10" fill="#fff"/><rect width="112" height="70" rx="10" fill="none" stroke="#ffd8cc" stroke-width="1.5"/><rect x="10" y="10" width="54" height="7" rx="3.5" fill="#e8590c"/><circle cx="34" cy="44" r="14" fill="#ffe0d4"/><path d="M34 44V30a14 14 0 0 1 13.3 18.3Z" fill="#ff6a55"/><g fill="#ffd8cc"><rect x="58" y="34" width="42" height="5" rx="2.5"/><rect x="58" y="44" width="34" height="5" rx="2.5"/><rect x="58" y="54" width="40" height="5" rx="2.5"/></g></g>
      <path d="M232 152l0 26 7-6 5 11 5-2-5-11 9-1Z" fill="#0f1a3a" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>
      ${spark(286, 40, 6)}${spark(30, 160, 4)}`);

  // Lập trình: máy tính xách tay có mã nhiều màu, tên lửa phóng lên, sao
  C.code = () => { const scr = uid('sc');
    return scene('#3b2a8f', '#7c4dff', '#c3a8ff', `<defs>${lg(scr, '#1b1640', '#241c55')}</defs>
      <g fill="#fff">${[[30, 30, 1.6], [70, 60, 1.2], [280, 26, 1.8], [250, 80, 1.2], [300, 140, 1.4], [20, 140, 1.2], [120, 22, 1.2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" opacity=".8"/>`).join('')}</g>
      <g transform="translate(244 26) rotate(30)"><path d="M0 -26c10 8 14 22 10 40H-10C-14 -4-10 -18 0-26Z" fill="#fff"/><circle cy="-6" r="5" fill="#7cc8ff" stroke="#3b2a8f" stroke-width="2"/><path d="M-10 6l-10 12 10-2ZM10 6l10 12-10-2Z" fill="#ff6a55"/><path d="M-6 14h12l-6 18Z" fill="#ffc53d"/><path d="M-3 14h6l-3 10Z" fill="#fff"/></g>
      ${shadow(158, 184, 116, 0.35)}
      <path d="M58 168h200l16 14H42Z" fill="#cfc6ff"/><path d="M42 182h232v4a4 4 0 0 1-4 4H46a4 4 0 0 1-4-4Z" fill="#a99cf2"/><rect x="140" y="170" width="36" height="5" rx="2.5" fill="#a99cf2"/>
      <rect x="70" y="58" width="176" height="112" rx="10" fill="#e9e4ff"/><rect x="78" y="66" width="160" height="96" rx="6" fill="url(#${scr})"/>
      <g fill="#ff6a55"><circle cx="88" cy="75" r="2.5"/></g><circle cx="96" cy="75" r="2.5" fill="#ffc53d"/><circle cx="104" cy="75" r="2.5" fill="#1fb36b"/>
      <g stroke-linecap="round" stroke-width="5"><path d="M90 92h22" stroke="#c792ff"/><path d="M118 92h40" stroke="#7cc8ff"/><path d="M100 106h30" stroke="#ffc53d"/><path d="M136 106h50" stroke="#5bd69a"/><path d="M100 120h18" stroke="#ff8fa3"/><path d="M124 120h28" stroke="#7cc8ff"/><path d="M90 134h14" stroke="#c792ff"/><path d="M110 134h60" stroke="#e9e4ff" stroke-opacity=".5"/><path d="M90 148h34" stroke="#5bd69a"/></g>
      <rect x="130" y="144" width="3" height="10" fill="#fff"/>
      ${spark(40, 96, 5, '#ffd34d')}${spark(290, 110, 4)}`); };

  // Phần cứng: bo mạch chủ nhìn từ trên – CPU, RAM, quạt, đường mạch
  C.hardware = () => { const pcb = uid('pb');
    return scene('#ffa65c', '#f2711c', '#ffe3c2', `<defs>${lg(pcb, '#22a06b', '#137a4d')}</defs>
      ${shadow(160, 184, 112, 0.28)}
      <g transform="translate(160 104) rotate(-8)"><rect x="-104" y="-72" width="208" height="144" rx="12" fill="url(#${pcb})"/><rect x="-104" y="-72" width="208" height="144" rx="12" fill="none" stroke="#0e6a42" stroke-width="2"/>
        <g stroke="#7fe0b0" stroke-width="1.6" fill="none" opacity=".6"><path d="M-80 -50h40v30h20M-80 40h60v-20M60 -50v30h20M40 50h40M-30 -60v20"/></g>
        <g fill="#ffd27a"><circle cx="-80" cy="-50" r="3"/><circle cx="-80" cy="40" r="3"/><circle cx="80" cy="-20" r="3"/><circle cx="80" cy="50" r="3"/></g>
        <rect x="-28" y="-36" width="56" height="56" rx="6" fill="#c7cfdc"/><rect x="-20" y="-28" width="40" height="40" rx="4" fill="#8d97ab"/><rect x="-20" y="-28" width="40" height="40" rx="4" fill="none" stroke="#fff" stroke-opacity=".4"/><text x="0" y="-2" text-anchor="middle" font-family="Inter, Arial" font-weight="800" font-size="10" fill="#fff">CPU</text>
        <g>${[0, 1, 2, 3].map((i) => `<rect x="${46 + i * 12}" y="-56" width="7" height="90" rx="2" fill="${i < 2 ? '#2f3fb8' : '#4a63f5'}"/><rect x="${46 + i * 12}" y="-56" width="7" height="8" rx="2" fill="#ffd27a"/>`).join('')}</g>
        <circle cx="-62" cy="-2" r="26" fill="#2b2f3a"/><circle cx="-62" cy="-2" r="22" fill="#3a4050"/><g fill="#5a6378">${[0, 60, 120, 180, 240, 300].map((a) => `<path d="M-62 -2 Q-56 -20 -48 -18 Q-54 -8 -62 -2Z" transform="rotate(${a} -62 -2)"/>`).join('')}</g><circle cx="-62" cy="-2" r="6" fill="#ff6a55"/>
        <rect x="-40" y="40" width="70" height="18" rx="3" fill="#1d2440"/><rect x="-36" y="44" width="62" height="10" rx="2" fill="#2f3fb8"/>
      </g>
      ${spark(286, 40, 6)}${spark(36, 50, 5)}${spark(280, 160, 4)}`); };

  // minh hoạ trạng thái rỗng: hòn đảo nhỏ + ống nhòm (dùng chung)
  C.empty = () => `<svg viewBox="0 0 200 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><ellipse cx="100" cy="122" rx="78" ry="10" fill="#4a63f5" opacity=".08"/><path d="M40 118c10-18 34-28 60-28s50 10 60 28Z" fill="#fde5b3"/><path d="M96 92c1-16 4-28 12-40" stroke="#a8743d" stroke-width="5" stroke-linecap="round" fill="none"/><g fill="#5bd69a"><path d="M108 52c-12-7-27-5-35 4 11-2 21-1 35-4Z"/><path d="M108 52c4-12 17-19 30-16-9 4-17 9-30 16Z"/><path d="M108 52c11-3 23 2 27 13-9-4-17-6-27-13Z"/></g><circle cx="150" cy="34" r="14" fill="#ffe08a"/><g transform="translate(60 74) rotate(-20)"><rect x="-14" y="-6" width="12" height="16" rx="5" fill="#2f3fb8"/><rect x="2" y="-6" width="12" height="16" rx="5" fill="#2f3fb8"/><rect x="-4" y="-2" width="8" height="6" fill="#4a63f5"/><circle cx="-8" cy="12" r="4" fill="#a9d8ff"/><circle cx="8" cy="12" r="4" fill="#a9d8ff"/></g></svg>`;

  const cover = (k) => (C[k] || C.island)();
  window.DS = Object.assign(window.DS || {}, { logo, cover, covers: Object.keys(C).filter((k) => k !== 'empty'), emptyArt: C.empty });
})();
