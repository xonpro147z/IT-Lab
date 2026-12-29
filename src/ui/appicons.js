// Biểu tượng ứng dụng / ngôn ngữ / phòng học (SVG tự vẽ – ô màu + chữ cái, KHÔNG sao chép logo thương hiệu)
const T = (bg, inner, r = 12) => `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="g${bg.replace(/[^a-z0-9]/gi, '')}" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs><rect x="2" y="2" width="44" height="44" rx="${r}" fill="${bg}"/><rect x="2" y="2" width="44" height="44" rx="${r}" fill="url(#g${bg.replace(/[^a-z0-9]/gi, '')})"/>${inner}</svg>`;
const L = (txt, size = 22, y = 32, c = '#fff', fam = 'Segoe UI, Inter, Arial') => `<text x="24" y="${y}" text-anchor="middle" font-family="${fam}" font-weight="800" font-size="${size}" fill="${c}">${txt}</text>`;
const P = (d, c = '#fff', w = 2.6) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const APP_ICONS = {
  word: T('#2b6cd8', '<rect x="25" y="12" width="15" height="24" rx="2" fill="#fff" opacity=".28"/>' + P('M28 18h9M28 23h9M28 28h9M28 33h6', '#fff', 1.6) + L('W', 20, 31, '#fff').replace('x="24"', 'x="17"')),
  excel: T('#15803d', '<rect x="25" y="12" width="15" height="24" rx="2" fill="#fff" opacity=".28"/>' + P('M25 20h15M25 28h15M32.5 12v24', '#fff', 1.4) + L('X', 20, 31, '#fff').replace('x="24"', 'x="17"')),
  ppt: T('#d9531e', '<circle cx="33" cy="22" r="8" fill="#fff" opacity=".3"/><path d="M33 14a8 8 0 0 1 8 8h-8z" fill="#fff" opacity=".85"/>' + L('P', 20, 33, '#fff').replace('x="24"', 'x="16"')),
  office: T('#e8eaf0', '<rect x="9" y="9" width="14" height="14" rx="3" fill="#2b6cd8"/><rect x="25" y="9" width="14" height="14" rx="3" fill="#15803d"/><rect x="9" y="25" width="14" height="14" rx="3" fill="#d9531e"/><rect x="25" y="25" width="14" height="14" rx="3" fill="#7c3aed"/>' + L('W', 10, 20).replace('x="24"', 'x="16"') + L('X', 10, 20).replace('x="24"', 'x="32"') + L('P', 10, 36).replace('x="24"', 'x="16"') + L('+', 12, 37).replace('x="24"', 'x="32"')),
  python: T('#2c5f8a', '<path d="M2 30L46 14v20a12 12 0 0 1-12 12H14A12 12 0 0 1 2 34z" fill="#f2c94c"/>' + L('Py', 19, 31, '#fff').replace('fill="#fff"', 'fill="#fff" stroke="#1d3d5a" stroke-width=".8"')),
  web: T('#e4572e', L('&lt;/&gt;', 16, 30)),
  html: T('#e4572e', L('&lt;/&gt;', 16, 30)),
  js: T('#c79a00', L('JS', 20, 32)),
  sql: T('#0f766e', '<ellipse cx="24" cy="15" rx="11" ry="4.5" fill="#fff"/><path d="M13 19c0 2.500 5 4.500 11 4.500s11-2 11-4.500v6c0 2.500-5 4.500-11 4.500s-11-2-11-4.500zM13 29c0 2.500 5 4.500 11 4.500s11-2 11-4.500v4c0 2.500-5 4.500-11 4.500s-11-2-11-4.500z" fill="#fff"/>'),
  cpp: T('#1e4f9c', L('C', 22, 32).replace('x="24"', 'x="15"') + L('++', 13, 29).replace('x="24"', 'x="32"')),
  scratch: T('#f59f00', '<path d="M12 18h6l2 3h8l2-3h6v14H12z" fill="#fff" opacity=".95"/><circle cx="20" cy="25" r="1.8" fill="#f59f00"/><circle cx="28" cy="25" r="1.8" fill="#f59f00"/>'),
  pcbuild: T('#334155', '<rect x="14" y="14" width="20" height="20" rx="3" fill="#94a3b8"/><rect x="19" y="19" width="10" height="10" rx="1.5" fill="#0ea5e9"/>' + P('M18 10v4M24 10v4M30 10v4M18 34v4M24 34v4M30 34v4M10 18h4M10 24h4M10 30h4M34 18h4M34 24h4M34 30h4', '#cbd5e1', 2)),
  teardown: T('#475569', P('M15 33l11-11M28 12a7 7 0 0 0-6 10l-9 9 4 4 9-9a7 7 0 0 0 10-6l-4 4-4-1-1-4z', '#fde68a', 2.4)),
  explore: T('#0f766e', '<circle cx="21" cy="21" r="9" fill="none" stroke="#fff" stroke-width="3"/>' + P('M28 28l9 9', '#fff', 3.5)),
  network: T('#1d4ed8', '<circle cx="24" cy="13" r="4" fill="#fff"/><circle cx="13" cy="33" r="4" fill="#fff"/><circle cx="35" cy="33" r="4" fill="#fff"/>' + P('M24 17v6M24 23L13 29M24 23l11 6', '#bfdbfe', 2.4)),
  keys: T('#3f3f46', '<rect x="10" y="15" width="28" height="18" rx="4" fill="#fafafa"/>' + L('Ctrl', 9, 27, '#3f3f46')),
  typing: T('#f59e0b', '<path d="M14 30c0-8 4-14 10-14s10 6 10 14z" fill="#fff"/><path d="M15 20l2-8 5 5M33 20l-2-8-5 5" fill="#fff"/><circle cx="20" cy="24" r="1.7" fill="#78350f"/><circle cx="28" cy="24" r="1.7" fill="#78350f"/><rect x="10" y="31" width="28" height="7" rx="2" fill="#78350f"/>'),
  wiki: T('#7c3aed', '<path d="M12 13h10c2 0 2 1 2 2v20c0-1-1-2-2-2H12zM36 13H26c-2 0-2 1-2 2v20c0-1 1-2 2-2h10z" fill="#fff"/>'),
  island: T('#0ea5e9', '<ellipse cx="24" cy="36" rx="15" ry="4" fill="#fde68a"/>' + P('M24 35c0-8 1-13 3-17', '#92400e', 2.6) + '<path d="M27 18c-5-4-11-2-13 1 4-1 8 0 13-1zM27 18c4-5 10-4 12-1-4 0-8-1-12 1zM27 18c0-5 3-8 6-8-1 3-3 5-6 8z" fill="#22c55e"/>'),
  safety: T('#be185d', '<path d="M24 9l12 5v9c0 8-5 13-12 16-7-3-12-8-12-16v-9z" fill="#fff"/>' + P('M18 24l4 4 8-8', '#be185d', 3)),
  career: T('#16a34a', '<circle cx="24" cy="24" r="12" fill="none" stroke="#fff" stroke-width="3"/><path d="M24 15l4 9-4 9-4-9z" fill="#fff"/>'),
  quiz: T('#15803d', L('?', 26, 34)),
  profile: T('#166534', '<rect x="10" y="12" width="28" height="24" rx="3" fill="#fff"/><circle cx="19" cy="22" r="4" fill="#166534"/><path d="M13 32c1-4 3-5 6-5s5 1 6 5z" fill="#166534"/>' + P('M28 20h6M28 25h6M28 30h4', '#166534', 2)),
};
export const appIcon = (id, size = 40) => (APP_ICONS[id] || '').replace('<svg ', `<svg width="${size}" height="${size}" `);
