// Số liệu thiết kế ba trò riêng của đảo, do Antigravity (Gemini) thiết kế. Đổi đường đua, màu, độ khó thì sửa ở đây.
export const RACE = {
  name: 'Đường đua Bo Mạch', tagline: 'Phóng xe đồ chơi giữa thế giới linh kiện rực rỡ', laps: 3, width: 11, maxSpeed: 15.5, accel: 11.5, brake: 18, turnRate: 2.6, offTrackFactor: 0.58, verge: 2.6, bridge: [0.53, 0.73, 4.2, 0.055],
  track: [[-20, 46], [0, 48], [20, 48], [38, 42], [50, 26], [52, 6], [48, -14], [38, -32], [22, -44], [4, -38], [-14, -38], [-32, -44], [-48, -32], [-52, -12], [-48, 8], [-38, 30]],
  items: { boost: ['⚡', 'Tia tăng tốc', 2.5], shield: ['🛡️', 'Vòng bảo vệ', 4.5], slow: ['🫧', 'Bong bóng trễ', 2.5] }, itemSpots: [0.12, 0.36, 0.62, 0.86], boostPads: [0.06, 0.28, 0.54, 0.78],
  cars: [['Tí Xung', '#ff6f8e', '#fff4dc', 0.8], ['Bé Bít', '#4aa8ff', '#ffe066', 0.72], ['Củ Sạc', '#ffd43b', '#7a5cf0', 0.64], ['Chíp Bông', '#5cd67d', '#ff9ec7', 0.56]],
  palette: { ground: '#5bc48a', road: '#4e6e8e', edge: '#ffd966', sky: '#a8e6ff', prop1: '#7a6bf0', prop2: '#ff8fb1', prop3: '#63d2ff' },
  // bốn khu theo chiều chạy: [từ, tới, tên, màu nền]
  zones: [[0.94, 0.24, 'Phố Vi Xử Lý', '#5bc48a'], [0.24, 0.5, 'Rừng Tụ Điện', '#7cc96a'], [0.5, 0.76, 'Cầu Vượt RAM', '#54bfae'], [0.76, 0.94, 'Thung Lũng Quạt Gió', '#8fce74']],
  props: [['cpu', 0, 2, 2.3], ['gpu', -24, 17, 1.05, 0.5], ['ram', 17, 8, 1.4, 0.35], ['ram', 24, 9, 1.4, 0.35], ['ram', 31, 8, 1.4, 0.35], ['capacitor', 28, -8, 1.4], ['capacitor', 21, -15, 1.7], ['caps', 30, -17, 1.4], ['capacitor', 12, -22, 1.3], ['fan', -21, -8, 1.7], ['heatsink', -28, -17, 1.2, 0.4], ['led', 8, 24, 1.1], ['led', -8, 24, 1.1], ['led', -36, 2, 1.1], ['led', 36, 22, 1.1], ['caps', -10, -21, 1.2],
    ['heatsink', 58, 44, 1.6, -0.8], ['fan', 70, 14, 2], ['cpu', 70, -20, 1.6, 0.6], ['capacitor', 58, -40, 1.9], ['capacitor', 48, -52, 1.5], ['caps', 36, -58, 1.9], ['gpu', 8, -60, 1.5, 0.1], ['ram', -28, -62, 1.7, 1.3], ['ram', -41, -60, 1.7, 1.1], ['fan', -70, -30, 2], ['fan', -72, 6, 2], ['heatsink', -62, 34, 1.7, 0.7], ['capacitor', -50, 54, 1.6], ['led', -36, 66, 1.4], ['led', 34, 64, 1.4], ['gpu', 74, 52, 1.6, -0.9]],
};
export const MIX = {
  name: 'Phòng pha Ánh sáng', tagline: 'Trộn ba tia Đỏ, Lục, Lam để tạo sắc màu màn hình', pass: 70, stars: [70, 85, 95],
  rounds: [[[255, 0, 0], 'Đỏ tươi', 'Chỉ bật đèn Đỏ tối đa (255) thì màn hình hiện màu đỏ rực.', 35], [[255, 255, 0], 'Vàng chanh', 'Đỏ và Lục cùng mức 255 cộng lại thành màu vàng sáng.', 40], [[0, 255, 255], 'Xanh ngọc', 'Lục cộng Lam, không có Đỏ, cho màu xanh ngọc mát mắt.', 40], [[255, 136, 51], 'Cam kẹo', 'Màu cam: giữ Đỏ cao, hạ Lục xuống giữa và thêm chút Lam.', 45], [[170, 119, 238], 'Tím oải hương', 'Cả ba đèn đều khá sáng thì màu dịu lại như phấn.', 50]],
  facts: ['Mỗi điểm ảnh trên màn hình được ghép từ ba đèn siêu nhỏ: Đỏ, Lục và Lam.', 'Khi cả ba đèn cùng tắt ở mức 0, màn hình hiện màu đen.', 'Khi cả ba đèn cùng sáng tối đa ở mức 255, ánh sáng cộng lại thành màu trắng.', 'Mã màu #RRGGBB dùng hai chữ số cho mỗi đèn, từ 00 đến FF.'],
};
export const PUSH = {
  name: 'Đảo Phao Lăn', tagline: 'Lăn nhanh, húc bật bạn khỏi sàn nổi đang thu nhỏ', rounds: 3, radius: 14, shrinkTo: 4.5, roundSeconds: 45, moveAccel: 28, maxSpeed: 9.5, friction: 4.2, dashSpeed: 17, dashCooldown: 2.2, bounce: 1.35,
  bots: [['Mít Tròn', '#ffb74d', '#fff3c4', 0.82, 0.42], ['Mây Xanh', '#4fc3f7', '#ffffff', 0.5, 0.85], ['Cốm Vui', '#81c784', '#ffe082', 0.66, 0.64]], player: '#ff6b8b', palette: { water: '#5ec8f2', floor: '#fff2d6', ring: '#ff8a65', sky: '#b5ecff' },
};
// hai sân bóng trên đảo. Máy chủ trận đấu (rt-games.js) không dựng cảnh 3D nên lấy kích thước ở đây; test/unit/rt.test.js đối chiếu với map.js và school.js
export const FIELDS = [{ x: -26, z: -66, w: 11, d: 7, goal: 1.8, name: 'Sân bóng mini', max: 3 }, { x: 148, z: -114, w: 16, d: 10, goal: 2.4, name: 'Sân bóng đá', max: 6 }];
export const MATCH_SEC = 180;
// thêm bốn xe khi mở phòng tám người
export const RACE_MORE = [['Tép Bơ', '#ff9d3d', '#fff4dc', 0.7], ['Mận Tím', '#b07bff', '#ffe066', 0.68], ['Bắp Rang', '#fff0c2', '#7a5cf0', 0.62], ['Rêu Non', '#3fc7b0', '#ff9ec7', 0.6]];
