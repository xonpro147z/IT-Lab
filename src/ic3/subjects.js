// Môn học: chỉ Tin học & IC3, chia theo cấp. Mỗi đề / bài giảng có subject (id môn) và topic (id chủ đề, có thể trống).
const IC3 = [ // 7 chủ đề chuẩn IC3 GS6 (dùng chung cho Spark và GS6)
  { id: 'd1', n: 'Kiến thức cơ bản về công nghệ' }, { id: 'd2', n: 'Công dân số' }, { id: 'd3', n: 'Quản lí thông tin' },
  { id: 'd4', n: 'Sáng tạo nội dung' }, { id: 'd5', n: 'Truyền thông' }, { id: 'd6', n: 'Cộng tác' }, { id: 'd7', n: 'An toàn và bảo mật' },
];
const TIN = [ // 7 chủ đề của chương trình Tin học 2018 (lớp 3–12)
  { id: 'A', n: 'A. Máy tính và em / cộng đồng' }, { id: 'B', n: 'B. Mạng máy tính và Internet' }, { id: 'C', n: 'C. Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin' },
  { id: 'D', n: 'D. Đạo đức, pháp luật và văn hoá trong môi trường số' }, { id: 'E', n: 'E. Ứng dụng tin học' }, { id: 'F', n: 'F. Giải quyết vấn đề với sự trợ giúp của máy tính' }, { id: 'G', n: 'G. Hướng nghiệp với tin học' },
];
const ic3 = (id, n, k, c) => ({ id, n, k, c, ic3: true, ic: (id[0] === 's' ? 'S' : 'L') + id.slice(-1), topics: IC3 });
const tin = (g, c) => ({ id: 'tin' + g, n: 'Tin học ' + g, k: 'Khối ' + g, c, ic: String(g), topics: g < 6 ? TIN.slice(0, 6) : TIN });
export const GROUPS = [
  { n: 'Tiểu học', subs: [ic3('spark1', 'IC3 GS6 Spark Level 1', 'Khối 3', '#ff9f0a'), ic3('spark2', 'IC3 GS6 Spark Level 2', 'Khối 4', '#ff9f0a'), ic3('spark3', 'IC3 GS6 Spark Level 3', 'Khối 5', '#ff9f0a'), tin(3, '#34c759'), tin(4, '#34c759'), tin(5, '#34c759')] },
  { n: 'THCS', subs: [ic3('gs1', 'IC3 GS6 Level 1', 'Khối 6', '#0a84ff'), ic3('gs2', 'IC3 GS6 Level 2', 'Khối 7', '#0a84ff'), ic3('gs3', 'IC3 GS6 Level 3', 'Khối 8', '#0a84ff'), tin(6, '#5856d6'), tin(7, '#5856d6'), tin(8, '#5856d6'), tin(9, '#5856d6')] },
  { n: 'THPT', subs: [tin(10, '#af52de'), tin(11, '#af52de'), tin(12, '#af52de')] },
];
export const SUBJECTS = GROUPS.flatMap((g) => g.subs.map((s) => ({ ...s, g: g.n })));
// đề cũ (môn đã bỏ: Toán, Văn… hoặc 'tin' chung) hiện ở mục này để thầy cô xếp lại môn
export const OTHER = { id: 'other', n: 'Chưa xếp môn', k: '', c: '#8e8e93', ic: '?', topics: [] };
export const subjOf = (s) => SUBJECTS.find((x) => x.id === (s && s.subject)) || OTHER;
export const topicOf = (s) => subjOf(s).topics.find((t) => t.id === (s && s.topic)) || null;
export const isLesson = (s) => !!s && s.kind === 'lesson';
// <select> chọn môn, chia nhóm theo cấp
export const subjOptions = (cur) => GROUPS.map((g) => `<optgroup label="${g.n}">${g.subs.map((s) => `<option value="${s.id}" ${cur === s.id ? 'selected' : ''}>${s.n} (${s.k})</option>`).join('')}</optgroup>`).join('') + (cur && !SUBJECTS.some((s) => s.id === cur) ? `<option value="${cur}" selected>— Chưa xếp môn —</option>` : '');
export const topicOptions = (sid, cur) => `<option value="">Tổng hợp (không theo chủ đề)</option>` + (SUBJECTS.find((s) => s.id === sid) || OTHER).topics.map((t) => `<option value="${t.id}" ${cur === t.id ? 'selected' : ''}>${t.n}</option>`).join('');

// ảnh bìa sách của môn (covers/<id>.jpg); môn chưa có ảnh → bìa vẽ bằng CSS cùng màu môn
const COVERS = new Set(['spark1', 'spark2', 'spark3', 'gs1', 'gs2', 'gs3', 'tin3', 'tin4', 'tin5', 'tin6', 'tin7', 'tin8', 'tin9', 'tin10', 'tin11', 'tin12']);
export const cover = (s, cls = '') => (s && COVERS.has(s.id) ? `<img class="cov ${cls}" src="covers/${s.id}.jpg" alt="" loading="lazy" draggable="false">`
  : `<span class="cov fb ${cls}" style="--c:${(s && s.c) || '#8e8e93'}"><small>${s && s.ic3 ? 'IC3' : s && s.id !== 'other' ? 'TIN HỌC' : ''}</small><b>${s ? s.ic : '?'}</b></span>`);
