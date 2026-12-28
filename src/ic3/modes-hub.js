// Trung tâm chọn hình thức hoạt động (từ 2.21): chọn bộ câu hỏi → chọn một trong năm chế độ → thiết lập → mời lớp.
// Bộ câu hỏi giữ nguyên khi đổi chế độ. Trò chơi trong Sân chơi chỉ liệt kê những trò chơi được thật.
import { ico } from '../ui/icons.js';
import { GROUPS, OTHER, subjOf } from './subjects.js';
import { pickQs } from './pick.js';
import { PLAY } from './play-info.js';
import { metaOf, filterBank, LEVELS, norm } from './qbank.js';

const ART = (n) => `<span class="mh-art" aria-hidden="true"><img class="bg" src="art/${n}-bg.webp" alt="" draggable="false"><img class="ch" src="art/${n}-ch.webp" alt="" draggable="false"></span>`;
const mins = (n, s, cap = 60) => { const m = Math.max(3, Math.min(cap, Math.round((n * s) / 60))); return `Khoảng ${m} phút`; };
export const CARDS = [
  ['solo', 'Thông thường', 'Mỗi em làm theo tốc độ của mình, đúng liền nhau thì được thưởng.', (n) => mins(n, 35), 'Tới 80 em', ['Mỗi em nhận đủ câu của đề, thứ tự khác nhau. Trả lời xong thấy ngay đúng hay sai và lời giải.', 'Câu sai quay lại một lần sau vài câu, làm đúng được nửa điểm. Hết đề thì em ôn lại các câu còn sai.', 'Điểm học tập chỉ tính lần trả lời đầu tiên. Điểm trò chơi có thêm chuỗi đúng, vật phẩm và tốc độ nếu thầy cô bật.']],
  ['mastery', 'Đỉnh cao tinh thông', 'Leo núi bằng kiến thức. Câu sai được luyện lại tới khi vững.', (n) => mins(n, 50), 'Tới 80 em', ['Mỗi câu nắm vững là lên một bậc. Câu sai quay lại sau vài câu để em làm lại.', 'Đủ mốc thầy cô chọn thì cắm cờ trên đỉnh. Hết số lượt luyện của một câu thì em được đi tiếp, không bị kẹt.', 'Qua mỗi chặng có trạm nghỉ, chọn một ba lô vật phẩm hoặc chơi một trò nhỏ.']],
  ['play', 'Sân chơi', 'Các trò thi dùng chung bộ câu hỏi: đua xe, kéo co, rung chuông vàng và nhiều trò khác.', () => 'Tuỳ trò', '2 đến 80 em', ['Chọn một trò, xem hướng dẫn và yêu cầu máy.', 'Bộ câu hỏi giữ nguyên, đổi trò không phải chọn lại đề.']],
  ['test', 'Chế độ kiểm tra', 'Yên tĩnh, không vật phẩm, không bảng hạng. Bài tự lưu trên máy thầy cô.', (n) => mins(n, 60, 90), 'Tới 80 em', ['Em tự chuyển câu, đánh dấu câu chưa chắc, nộp khi xong. Hết giờ máy tự nộp.', 'Bài lưu sau mỗi câu trên máy thầy cô. Mất mạng hay tắt máy thì vào lại làm tiếp.', 'Đáp án và điểm chỉ hiện khi thầy cô cho phép. Bài chấm trên máy thầy cô.']],
  ['group', 'Chế độ nhóm', 'Từ 2 đến 12 đội, sáu cách thi: tính điểm, tiếp sức, thảo luận, đối đầu, hợp tác.', (n) => mins(n, 40), '4 đến 80 em', ['Chia đội tự động, ngẫu nhiên, cân bằng theo kết quả học tập, hoặc kéo từng em.', 'Đặt tên, màu, biểu tượng và đội trưởng cho mỗi đội ngay ở sảnh chờ.', 'Đội đông hay ít đều công bằng vì điểm được tính theo sĩ số.']],
];
const TAGS = { all: 'Tất cả', solo: 'Cá nhân', team: 'Đồng đội', coop: 'Hợp tác', plan: 'Chiến thuật', act: 'Hành động', adv: 'Phiêu lưu', sim: 'Mô phỏng', low: 'Máy cấu hình yếu' };
// [mã, tên, mô tả, nhãn, số người, thời lượng, máy, hướng dẫn]
const G5 = (id, tags, ppl, time, pc = 'Sân 3D, tự giảm chi tiết trên máy yếu') => [id, PLAY[id][0], PLAY[id][1], tags, ppl, time, pc, PLAY[id][2]];
export const GAMES = [
  G5('grid', ['team', 'plan'], '4 đến 80 em, hoặc chỉ cần màn chiếu', () => '8 đến 20 phút'),
  G5('duel', ['solo', 'act'], '2 đến 80 em', () => '5 đến 15 phút'),
  G5('summit', ['solo', 'adv'], '1 đến 80 em', () => '5 đến 12 phút'),
  G5('safe', ['solo', 'plan'], '2 đến 80 em', () => '6 đến 15 phút'),
  G5('energy', ['solo', 'team', 'act', 'plan'], '2 đến 48 em', () => '4 đến 10 phút', 'Sân 3D, nên dùng chuột. Tự giảm chi tiết trên máy yếu'),
  ['bell', 'Rung chuông vàng', 'Cả lớp lên sàn. Sai thì về khán đài, em trụ lại được rung chuông.', ['solo', 'act'], '5 đến 80 em', (n) => mins(n, 40), 'Sân 3D, tự giảm chi tiết trên máy yếu', ['Cả lớp cùng trả lời một câu. Sai hết số cơ hội thì về khán đài.', 'Em ở khán đài vẫn trả lời để chờ thầy cô cứu trợ.', 'Ai trụ tới câu cuối thì bước lên rung chuông.']],
  ['race', 'Đua xe kiến thức', 'Trả lời đúng thì xe tăng tốc. Học sinh không phải lái xe.', ['solo', 'team', 'act'], '2 đến 80 em', (n) => mins(n, 40), 'Sân 3D, tự giảm chi tiết trên máy yếu', ['Em chọn màu xe ở vạch xuất phát.', 'Mỗi câu đúng xe chạy thêm 100 mét, nhanh và đúng liền nhau được thêm một chút.', 'Chơi cá nhân hoặc 2 đến 4 đội, đội tính theo trung bình.']],
  ['tug', 'Kéo co đồng đội', 'Hai đội trả lời liên tục, mỗi câu đúng kéo dây về đội mình.', ['team', 'act'], '4 đến 80 em', () => '3 đến 10 phút', 'Sân 3D, tự giảm chi tiết trên máy yếu', ['Máy chia lớp thành hai đội.', 'Mỗi em tự làm liên tục, không chờ bạn. Câu đúng kéo dây về phía đội mình.', 'Kéo qua vạch hoặc hết giờ thì có đội thắng. Đội ít người vẫn kéo khoẻ bằng đội đông.']],
  ['classic', 'Thi cùng câu', 'Cả lớp cùng trả lời từng câu trên màn chiếu, đúng và nhanh được nhiều điểm.', ['solo', 'low'], '2 đến 80 em', (n) => mins(n, 35), 'Chạy tốt trên máy yếu', ['Câu hỏi hiện trên màn chiếu và máy của em cùng lúc.', 'Trả lời đúng và nhanh được nhiều điểm. Hết giờ thì xem đáp án chung.']],
  ['team', 'Đấu đội cùng câu', 'Hai đến bốn đội cùng trả lời từng câu, tính điểm trung bình.', ['team', 'low'], '4 đến 80 em', (n) => mins(n, 35), 'Chạy tốt trên máy yếu', ['Máy chia đội ngẫu nhiên khi bắt đầu.', 'Cả lớp cùng một câu. Điểm đội là trung bình của các thành viên.']],
  ['hacker', 'Truy tìm mật khẩu', 'Trả lời đúng để mở ổ dữ liệu, suy luận mật khẩu của bạn để lấy điểm.', ['solo', 'plan', 'low'], '4 đến 80 em', () => '5 đến 15 phút', 'Chạy tốt trên máy yếu', ['Em chọn một mật khẩu giả lập, chỉ dùng trong trò chơi.', 'Câu đúng được mở một ổ: điểm, khiên, bộ giải mã hoặc một lượt đoán mật khẩu.', 'Bị đoán trúng thì làm một thử thách ngắn để khôi phục máy.']],
  ['cafe', 'Quản lý quán cà phê', 'Trả lời đúng để nhập món, phục vụ khách và nâng cấp quán.', ['solo', 'plan', 'sim', 'low'], '1 đến 80 em', () => '5 đến 15 phút', 'Chạy tốt trên máy yếu', ['Câu đúng thì kho có thêm món.', 'Bấm vào khách để phục vụ trước khi khách hết kiên nhẫn.', 'Dùng tiền nâng bếp, thêm bàn, mở món mới. Quán nhiều tiền nhất dẫn đầu.']],
];
export const nameOf = (m) => (CARDS.find((c) => c[0] === m) || GAMES.find((g) => g[0] === m) || ['', m])[1];

// ---------- thiết lập: [khoá, nhãn, kiểu, giá trị mặc định, lựa chọn hoặc giải thích, điều kiện hiện] ----------
const DUR = (d, L = [3, 5, 7, 10, 15, 20, 30, 45, 60]) => ['dur', 'Thời gian tối đa', 'pick', d, L.map((n) => [n, n + ' phút'])], TIME = ['time', 'Thời gian mỗi câu', 'pick', 20, [10, 15, 20, 30, 45, 60, 90].map((n) => [n, n + ' giây'])];
const FLOW = [['streak', 'Thưởng chuỗi đúng', 'on', true, 'Từ câu đúng thứ ba liền nhau được thêm 100 điểm'], ['speed', 'Điểm thưởng tốc độ', 'on', false, 'Trả lời nhanh được nhiều điểm trò chơi hơn, không đổi điểm học tập'], ['items', 'Vật phẩm hỗ trợ', 'on', true, 'Đúng ba câu liền nhận Kính lúp, Nhân đôi hoặc Khiên'], ['redeem', 'Câu hỏi phục hồi', 'on', true, 'Câu sai quay lại một lần, đúng được nửa điểm'], ['review', 'Ôn lại câu sai', 'on', true, 'Hết đề thì làm lại các câu còn sai'], ['explain', 'Giải thích đáp án', 'on', true, 'Hiện đáp án đúng và lời giải sau khi em trả lời'], ['board', 'Bảng xếp hạng trực tiếp', 'on', true, 'Tắt thì em chỉ thấy tiến độ của mình'], ['music', 'Nhạc nền', 'on', true, 'Phát trên máy em, theo âm lượng của em'], ['fx', 'Hiệu ứng đúng, sai', 'on', true, 'Hình động và âm thanh khi trả lời'], ['mix', 'Đảo thứ tự câu', 'on', true, 'Mỗi em một thứ tự khác nhau']];
const FORMS = [['avg', 'Điểm trung bình', 'Mỗi em tự làm, đội so điểm trung bình'], ['sum', 'Cộng điểm cả đội', 'Cộng điểm từng em, quy về cùng sĩ số'], ['relay', 'Trả lời tiếp sức', 'Từng em lần lượt trả lời, hết giờ thì chuyền bạn sau'], ['agree', 'Thảo luận, thống nhất', 'Quá nửa đội chọn giống nhau hoặc đội trưởng chốt'], ['duel', 'Đối đầu từng cặp', 'Hai đội một cặp, so điểm trung bình'], ['coop', 'Hợp tác cả lớp', 'Cả lớp cùng đạt một mốc số câu đúng']];
const LATE = ['late', 'Cho phép vào muộn', 'on', true, 'Em vào sau vẫn tham gia được'];
const PLAYON = [['explain', 'Giải thích đáp án', 'on', true, 'Hiện đáp án đúng và lời giải khi em trả lời sai'], ['mix', 'Đảo thứ tự câu', 'on', true, 'Câu không ra theo thứ tự trong đề'], ['music', 'Nhạc nền', 'on', true, 'Phát trên máy em, theo âm lượng của em'], ['fx', 'Âm thanh trò chơi', 'on', true, 'Tiếng đúng, sai và tiếng của kỹ năng'], LATE];
const ownFlow = (v) => !['relay', 'agree'].includes(v.form);
const FIELDS = {
  solo: [DUR(20), ['sec', 'Mốc giờ tính tốc độ', 'pick', 30, [15, 20, 30, 45, 60, 90].map((n) => [n, n + ' giây']), (v) => v.speed], ...FLOW, LATE],
  mastery: [DUR(20), ['goalP', 'Lên đỉnh khi nắm vững', 'pick', 80, [[70, '70% số câu'], [80, '80% số câu'], [90, '90% số câu'], [100, '100% số câu'], [0, 'Tự nhập']]], ['goalN', 'Mốc tự nhập (%)', 'num', 75, [50, 100], (v) => !+v.goalP], ['tries', 'Số lượt luyện mỗi câu', 'pick', 4, [[2, '2 lượt'], [3, '3 lượt'], [4, '4 lượt'], [6, '6 lượt'], [0, 'Tới khi đúng']]], ['map', 'Ngọn núi', 'pick', 'snow', [['snow', 'Đỉnh Tuyết'], ['volcano', 'Đảo Lửa'], ['jungle', 'Hoàng Liên Sơn']]], ['items', 'Trạm nghỉ có vật phẩm và trò nhỏ', 'on', true, 'Tắt thì em leo liền mạch'], ['hint', 'Vật phẩm Gợi ý', 'on', false, 'Bớt một phương án sai cho câu chọn đáp án', (v) => v.items], LATE],
  test: [DUR(45, [10, 15, 20, 30, 45, 60, 90, 120]), ['scale', 'Thang điểm', 'pick', 10, [[10, 'Thang 10'], [100, 'Thang 100']]], ['show', 'Sau khi kết thúc, em được xem', 'pick', 'none', [['none', 'Chưa cho xem gì'], ['score', 'Điểm số'], ['answers', 'Điểm và đáp án']]], ['pw', 'Mật khẩu phòng thi', 'text', '', 'Để trống nếu không cần'], ['mixQ', 'Đảo thứ tự câu hỏi', 'on', true, 'Mỗi em một thứ tự khác nhau'], ['mixA', 'Đảo thứ tự đáp án', 'on', true, 'Phương án của mỗi em xếp khác nhau'], ['early', 'Cho nộp bài sớm', 'on', true, 'Tắt thì em chỉ nộp được trong phút cuối'], ['watch', 'Ghi lại khi em rời cửa sổ', 'on', true, 'Ghi vào nhật ký phiên thi, không tự trừ điểm'], ['late', 'Cho phép vào muộn', 'on', false, 'Em vào sau làm trong thời gian còn lại']],
  group: [['form', 'Cách thi', 'cards', 'avg', FORMS], ['teams', 'Số đội', 'num', 4, [2, 12]], DUR(20), ['sec', 'Thời gian mỗi lượt', 'pick', 30, [15, 20, 30, 45, 60, 90].map((n) => [n, n + ' giây']), (v) => v.form === 'relay' || (ownFlow(v) && v.speed)], ['goalK', 'Mốc của cả lớp (% số câu đúng)', 'num', 70, [40, 100], (v) => v.form === 'coop'], ...FLOW.map((f) => [...f.slice(0, 5), ['streak', 'explain', 'music', 'fx', 'mix', 'board'].includes(f[0]) ? undefined : ownFlow]), LATE],
  bell: [TIME, ['lives', 'Số cơ hội mỗi em', 'pick', 1, [[1, '1, sai là rời sàn'], [2, '2'], [3, '3']]], ['rescues', 'Số lượt cứu trợ', 'pick', 1, [[0, '0'], [1, '1'], [2, '2'], [3, '3']]], LATE],
  grid: [['scr', 'Hình thức', 'cards', 'pc', [['pc', 'Mỗi em một máy', 'Cả lớp cùng trả lời, máy tự tính đội nào chiếm đảo'], ['tv', 'Chỉ dùng màn chiếu', 'Không cần máy học sinh, thầy cô nhập câu trả lời của từng đội']]], ['size', 'Kích thước bàn', 'pick', 4, [[3, '3 × 3'], [4, '4 × 4'], [5, '5 × 5'], [6, '6 × 6']]], ['teams', 'Số đội', 'num', 4, [2, 8]], ['rule', 'Cách thắng', 'pick', 'most', [['most', 'Nhiều đảo nhất'], ['line', 'Một hàng thẳng bất kỳ'], ['row', 'Một hàng ngang'], ['col', 'Một hàng dọc'], ['diag', 'Một đường chéo'], ['link', 'Vùng đảo liền nhau lớn nhất'], ['points', 'Nhiều điểm nhất']]], ['sec', 'Thời gian mỗi câu', 'pick', 25, [15, 20, 25, 30, 45, 60, 90].map((n) => [n, n + ' giây']), (v) => v.scr === 'pc'], DUR(20, [10, 15, 20, 30, 45]), ['special', 'Đảo đặc biệt', 'on', true, 'Khiên, nhân đôi, thử thách, trợ giúp, cơ hội thứ hai, bí ẩn'], ...PLAYON],
  duel: [['fmt', 'Cách ghép cặp', 'pick', 'random', [['random', 'Ngẫu nhiên'], ['level', 'Theo trình độ'], ['manual', 'Thầy cô chỉ định'], ['round', 'Vòng tròn'], ['knock', 'Loại trực tiếp'], ['bot', 'Luyện với máy']]], ['matches', 'Số trận mỗi em', 'pick', 3, [1, 2, 3, 4, 5, 6, 8].map((n) => [n, n + ' trận']), (v) => v.fmt !== 'knock'], ['bo', 'Mỗi trận', 'pick', 3, [[1, '1 hiệp'], [3, 'Thắng 2 trong 3 hiệp']]], ['sec', 'Thời gian mỗi hiệp', 'pick', 45, [30, 45, 60, 90].map((n) => [n, n + ' giây'])], DUR(15, [5, 10, 15, 20, 30]), ...PLAYON],
  summit: [['steps', 'Số câu đúng để lên đỉnh', 'pick', 16, [10, 12, 14, 16, 20, 24].map((n) => [n, `Khoảng ${n} câu`])], DUR(10, [5, 7, 10, 15, 20]), ['items', 'Vật phẩm hỗ trợ', 'on', true, 'Giày tăng tốc, phao cứu hộ và tiếp tế cho nhóm cuối'], ...PLAYON],
  safe: [['level', 'Độ khó mã két', 'pick', 1, [[1, 'Dễ, 3 ô trong 4 biểu tượng'], [2, 'Vừa, 3 ô trong 5 biểu tượng'], [3, 'Khó, 4 ô trong 6 biểu tượng']]], DUR(8, [5, 8, 10, 15, 20]), ...PLAYON],
  energy: [['teams', 'Cách chơi', 'pick', 4, [[0, 'Cá nhân'], [2, '2 đội'], [3, '3 đội'], [4, '4 đội'], [6, '6 đội']]], DUR(6, [3, 4, 6, 8, 10]), ...PLAYON],
  race: [TIME, ['teams', 'Cách chơi', 'pick', 0, [[0, 'Cá nhân'], [2, '2 đội'], [3, '3 đội'], [4, '4 đội']]], LATE], tug: [DUR(5)], classic: [TIME, LATE], team: [TIME, ['teams', 'Số đội', 'pick', 2, [[2, '2 đội'], [3, '3 đội'], [4, '4 đội']]], LATE], hacker: [DUR(7), LATE], cafe: [DUR(7), LATE],
};
const SAVE = 'thl.t.mode.', load = (m) => { let o = {}; try { o = JSON.parse(localStorage.getItem(SAVE + m)) || {}; } catch {} return Object.fromEntries(FIELDS[m].map(([k, , t, d]) => [k, o[k] === undefined || t === 'text' || typeof o[k] !== typeof d ? d : o[k]])); };

// ---------- trạng thái của trang ----------
let V = { step: 'set', src: null, tp: '', lv: '', n: 0, simple: false, mode: '', val: {}, tag: 'all', cls: [], who: null, find: '', sj: '' };
let CX = null, DATA = null;
export function startWith(src) { V = { ...V, step: 'mode', src, tp: '', lv: '', n: 0, simple: false }; } // chơi lại bằng chế độ khác với cùng bộ câu
export async function hub(ctx, { created, extra }) {
  CX = { ...ctx, created, extra }; const { T, $ } = ctx;
  const [lib, rs, acc] = await Promise.all([T.lib(), T.rt('state').catch(() => null), T.accList ? T.accList().catch(() => null) : null]); if (!$('#pane')) return;
  const BANK = [['L1', 'gs1', 'IC3 GS6 Level 1', ctx.L1], ['L2', 'gs2', 'IC3 GS6 Level 2', ctx.L2]].filter((b) => (b[3] || []).length).map(([k, sj, title, qs]) => ({ key: 'B:' + k, id: '', title, subject: sj, qs, bank: true }));
  const sets = (lib.sets || []).filter((s) => s.qs && s.qs.length && !['lesson', 'office', 'notice'].includes(s.kind)).map((s) => ({ ...s, key: 'S:' + s.id }));
  DATA = { sets, BANK, all: [...sets, ...BANK], classes: [], acc: ((acc && (acc.list || acc)) || []).filter((a) => a.role !== 'teacher') };
  { const C = new Map(((rs && rs.classes) || []).map((c) => [c.k, { k: c.k, name: c.cls, on: c.on }])), school = new Set(DATA.acc.map((a) => a.school)).size > 1; for (const a of DATA.acc) if (a.k && !C.has(a.k)) C.set(a.k, { k: a.k, name: a.cls + (school && a.school ? ', ' + a.school : ''), on: 0 }); DATA.classes = [...C.values()].sort((a, b) => String(a.name).localeCompare(String(b.name), 'vi', { numeric: true })); }
  if (window.__arenaPick) { const s = DATA.all.find((x) => x.key === 'S:' + window.__arenaPick); window.__arenaPick = null; if (s) { V = { ...V, src: s, step: 'mode', tp: '', lv: '', n: 0 }; } }
  if (V.src && V.src.key) V.src = DATA.all.find((x) => x.key === V.src.key) || null; if (!V.src) V.step = 'set'; draw();
}
// đổi trang có chuyển cảnh: tranh của thẻ vừa chọn bay về đầu trang thiết lập
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || (() => { try { return !!JSON.parse(localStorage.getItem('thl.ic3.prefs') || '{}').fewfx; } catch { return false; } })();
function go(step, from) { const run = () => { V.step = step; draw(); window.scrollTo(0, 0); }; if (from) from.style.viewTransitionName = 'mhart'; if (!document.startViewTransition || still()) return run(); document.startViewTransition(run); }
const pool = () => { const s = V.src; let L = filterBank(s.qs.map((q) => ({ q, set: s })), { tp: V.tp, lv: V.lv }).map((x) => x.q); if (V.simple) { const E = L.filter((q) => ['one', 'multi', 'yesno', 'drop'].includes(q.t)); if (E.length) L = E; } return L; };
const count = () => { const n = pool().length; return Math.min(60, V.n ? Math.min(V.n, n) : n); };
const crumbs = () => { const S = [['set', 'Bộ câu hỏi'], ['mode', 'Chế độ'], ['cfg', 'Thiết lập']], at = V.step === 'play' ? 1 : S.findIndex((x) => x[0] === V.step); return `<ol class="mh-steps">${S.map(([k, n], i) => `<li class="${i === at ? 'on' : i < at ? 'done' : ''}">${i < at ? `<button data-go="${k}">${n}</button>` : `<span ${i === at ? 'aria-current="step"' : ''}>${n}</span>`}</li>`).join('')}<li>Mời lớp</li></ol>`; };
const chosen = () => `<div class="mh-set"><div><small>Bộ câu hỏi</small><b>${CX.esc(V.src.title)}</b><span>${count()} câu</span></div><button class="btn ghost" data-go="set">Đổi bộ câu hỏi</button></div>`;

function draw() {
  const { $, esc } = CX, P = $('#pane'); if (!P) return; P.innerHTML = `<div id="arenaPane" class="mh">${V.step === 'set' ? stepSet() : V.step === 'mode' ? stepMode() : V.step === 'play' ? stepPlay() : stepCfg()}</div>`; void esc;
  P.onclick = click; P.onchange = change; P.oninput = (e) => { if (e.target.id === 'mhFind') { V.find = e.target.value; listSets(); } }; if (V.step === 'set') { listSets(); CX.extra(P.querySelector('#mhExtra')); } if (V.step === 'cfg') paintCfg();
}
// ---------- bước 1 ----------
function stepSet() {
  return `${crumbs()}<div class="mh-two"><section class="card mh-list"><div class="mh-lh"><h3>Chọn bộ câu hỏi</h3><input class="field" id="mhFind" type="search" placeholder="Tìm theo tên đề" value="${CX.esc(V.find)}" aria-label="Tìm theo tên đề"><select class="field" id="mhSj" aria-label="Lọc theo môn"><option value="">Mọi chương trình</option>${GROUPS.flatMap((g) => g.subs).filter((s) => DATA.all.some((x) => subjOf(x).id === s.id)).map((s) => `<option value="${s.id}" ${V.sj === s.id ? 'selected' : ''}>${CX.esc(s.n)}</option>`).join('')}</select></div><div id="mhSets" class="mh-sets" role="listbox" aria-label="Các bộ câu hỏi"></div></section>
    <aside class="card mh-pick" id="mhPick"></aside></div><div id="mhExtra"></div>`;
}
function listSets() {
  const { esc, $ } = CX, f = norm(V.find), L = DATA.all.filter((s) => (!V.sj || subjOf(s).id === V.sj) && (!f || norm(s.title).includes(f)));
  $('#mhSets').innerHTML = L.length ? L.map((s) => { const j = subjOf(s); return `<button role="option" aria-selected="${V.src === s}" data-set="${esc(s.key)}"><i style="--c:${j.c}">${esc(j.ic)}</i><span><b>${esc(s.title)}</b><small>${j === OTHER ? 'Chưa xếp môn' : esc(j.n)}${s.bank ? ', có sẵn trong phần mềm' : s.published ? ', đang mở cho học sinh' : ''}</small></span><em>${s.qs.length} câu</em></button>`; }).join('') : `<p class="muted">${DATA.sets.length ? 'Không có đề nào khớp.' : 'Thầy cô chưa soạn đề nào. Vào Đề ôn luyện để tạo đề, hoặc dùng câu hỏi có sẵn trong phần mềm.'}</p>`;
  pickPanel();
}
function pickPanel() {
  const { esc, $ } = CX, s = V.src, B = $('#mhPick'); if (!s) { B.innerHTML = '<h3>Chưa chọn bộ câu hỏi</h3><p class="muted">Bấm vào một bộ bên trái. Thầy cô chọn đề một lần, đổi chế độ không phải chọn lại.</p>'; return; }
  const M = s.qs.map((q) => metaOf(q, s)), cnt = (k) => M.reduce((o, m) => ((o[m[k] || '-'] = (o[m[k] || '-'] || 0) + 1), o), {}), tp = cnt('tp'), lv = cnt('lv'), T0 = [...new Set(M.map((m) => m.sj))].flatMap((x) => subjOf({ subject: x }).topics).filter((t, i, L) => L.findIndex((x) => x.id === t.id) === i && tp[t.id]), n = pool().length;
  B.innerHTML = `<h3>${esc(s.title)}</h3><div class="mh-form"><label>Chủ đề<select class="field" data-f="tp"><option value="">Mọi chủ đề</option>${T0.map((t) => `<option value="${t.id}" ${V.tp === t.id ? 'selected' : ''}>${esc(t.n)} (${tp[t.id]})</option>`).join('')}</select></label>
    <label>Độ khó<select class="field" data-f="lv" ${(lv['-'] || 0) === M.length ? 'disabled' : ''}><option value="">Mọi độ khó</option>${[1, 2, 3].filter((k) => lv[k]).map((k) => `<option value="${k}" ${+V.lv === k ? 'selected' : ''}>${LEVELS[k]} (${lv[k]})</option>`).join('')}</select></label>
    <label>Số câu dùng<select class="field" data-f="n"><option value="0">Cả bộ${n > 60 ? ', tối đa 60' : ''}</option>${[5, 10, 15, 20, 30, 45].filter((k) => k < n).map((k) => `<option value="${k}" ${V.n === k ? 'selected' : ''}>${k} câu</option>`).join('')}</select></label>
    <label class="chk"><input type="checkbox" data-f="simple" ${V.simple ? 'checked' : ''}> Chỉ dùng câu chọn đáp án</label></div>
    <p class="mh-count"><b>${count()}</b> câu sẽ dùng</p>${s.published && s.id ? '<p class="arwarn">Đề này đang mở cho học sinh, có em có thể đã xem đáp án. Trong lúc thi, máy thầy cô ngừng phát đề này.</p>' : ''}<button class="btn red mh-big" data-go="mode" ${n ? '' : 'disabled'}>Bắt đầu</button>`;
}
// ---------- bước 2 ----------
const card = ([id, n, d, t, p], i) => `<article class="mh-card m-${id} ${i > 2 ? 'wide' : ''}">${ART(id)}<div class="mh-tx"><h3>${n}</h3><p>${d}</p><ul class="mh-meta"><li>${ico('clock', 16) || ''}${t(count())}</li><li>${ico('people', 16)}${p}</li></ul><div class="mh-act"><button class="btn mh-go" data-mode="${id}">${id === 'play' ? 'Chọn trò chơi' : 'Bắt đầu'}</button><button class="mh-how" data-how="${id}">Hướng dẫn</button></div></div></article>`;
function stepMode() { return `${crumbs()}${chosen()}<div class="mh-cards">${CARDS.map(card).join('')}</div>`; }
function stepPlay() {
  const L = GAMES.filter((g) => V.tag === 'all' || g[3].includes(V.tag));
  return `${crumbs()}${chosen()}<div class="mh-ph"><button class="btn ghost" data-go="mode">Năm chế độ</button><h3>Sân chơi</h3><div class="mh-tags" role="group" aria-label="Lọc trò chơi">${Object.entries(TAGS).filter(([k]) => k === 'all' || GAMES.some((g) => g[3].includes(k))).map(([k, n]) => `<button data-tag="${k}" aria-pressed="${V.tag === k}">${n}</button>`).join('')}</div></div>
    <div class="mh-games">${L.map(([id, n, d, tg, p, t, pc]) => `<article class="mh-game"><span class="mh-th"><img src="art/${id}.webp" alt="Cảnh trong trò ${n}" loading="lazy" draggable="false"></span><div><h4>${n}</h4><p>${d}</p><small>${t(count())}. ${p}. ${pc}.</small><div class="mh-act"><button class="btn mh-go" data-mode="${id}">Chọn trò này</button><button class="mh-how" data-how="${id}">Hướng dẫn</button></div></div></article>`).join('')}</div>`;
}
function guide(id) {
  const c = CARDS.find((x) => x[0] === id), g = GAMES.find((x) => x[0] === id), n = (c || g)[1], L = c ? c[5] : g[7], d = document.createElement('div'); d.className = 'ic3-modal'; const old = document.activeElement;
  d.innerHTML = `<div class="card mh-guide" role="dialog" aria-modal="true" aria-label="Hướng dẫn ${n}">${c ? ART(id) : `<span class="mh-art"><img class="bg" src="art/${id}.webp" alt=""></span>`}<h3>${n}</h3><ol>${L.map((x) => `<li>${x}</li>`).join('')}</ol><div class="mh-act"><button class="btn mh-go" data-v="1">${id === 'play' ? 'Chọn trò chơi' : 'Dùng chế độ này'}</button><button class="btn ghost" data-v="0">Đóng</button></div></div>`;
  const end = (ok) => { d.remove(); removeEventListener('keydown', key, true); if (old && old.isConnected) old.focus({ preventScroll: true }); if (ok) pick(id); }, key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); end(false); } if (e.key === 'Tab') { e.preventDefault(); const [a, b] = d.querySelectorAll('button'); (document.activeElement === a ? b : a).focus(); } }; addEventListener('keydown', key, true); d.onclick = (e) => { const v = e.target.closest('[data-v]'); if (v || e.target === d) end(!!v && v.dataset.v === '1'); }; document.body.appendChild(d); d.querySelector('[data-v]').focus();
}
function pick(id, el) { if (id === 'play') return go('play', el); V.mode = id; V.val = load(id); go('cfg', el); }
// ---------- bước 3 ----------
function stepCfg() {
  const m = V.mode, c = CARDS.find((x) => x[0] === m), g = GAMES.find((x) => x[0] === m), { esc } = CX;
  return `${crumbs()}<div class="mh-two cfg"><aside class="mh-hero m-${c ? m : 'play'}"><span class="mh-heroart">${c ? ART(m) : `<span class="mh-art"><img class="bg" src="art/${m}.webp" alt=""></span>`}</span><div class="mh-tx"><h3>${(c || g)[1]}</h3><p>${(c || g)[2]}</p><button class="mh-how" data-how="${m}">Hướng dẫn</button><button class="mh-how" data-go="${c ? 'mode' : 'play'}">Đổi ${c ? 'chế độ' : 'trò chơi'}</button></div></aside>
    <section class="card mh-cfg"><div class="mh-form two"><label>Tên hoạt động<input class="field" id="mhTitle" maxlength="80" value="${esc(V.src.title)}"></label><label>Mời lớp<select class="field" id="mhCls"><option value="">Mọi lớp đang nối vào máy</option>${DATA.classes.map((k) => `<option value="${esc(k.k)}" ${V.cls[0] === k.k ? 'selected' : ''}>${esc(k.name || k.k)}${k.on ? ` (${k.on} em đang mở app)` : ''}</option>`).join('')}</select></label></div><div id="mhF"></div>${m === 'test' ? '<div id="mhWho"></div>' : ''}
    <div class="mh-foot"><span>${count()} câu, bộ "${esc(V.src.title)}"</span><button class="btn red mh-big" id="mhMake">Mời học sinh</button></div></section></div>`;
}
function paintCfg() {
  const v = V.val, F = FIELDS[V.mode].filter((f) => !f[5] || f[5](v)), { $, esc } = CX, val = ([k, n, t, , o]) => t === 'pick' ? `<label>${n}<select class="field" data-v="${k}">${o.map(([a, b]) => `<option value="${a}" ${String(a) === String(v[k]) ? 'selected' : ''}>${b}</option>`).join('')}</select></label>` : t === 'num' ? `<label>${n}<input class="field" type="number" data-v="${k}" min="${o[0]}" max="${o[1]}" value="${v[k]}"></label>` : t === 'text' ? `<label>${n}<input class="field" data-v="${k}" maxlength="20" value="${esc(v[k])}" placeholder="${o}" autocomplete="off"></label>` : '';
  const C = F.filter((f) => f[2] === 'cards'), S = F.filter((f) => ['pick', 'num', 'text'].includes(f[2])), O = F.filter((f) => f[2] === 'on');
  $('#mhF').innerHTML = `${C.map(([k, n, , , o]) => `<fieldset class="mh-forms"><legend>${n}</legend>${o.map(([a, b, c]) => `<label class="${v[k] === a ? 'on' : ''}"><input type="radio" name="mh-${k}" data-v="${k}" value="${a}" ${v[k] === a ? 'checked' : ''}><b>${b}</b><small>${c}</small></label>`).join('')}</fieldset>`).join('')}<div class="mh-form two">${S.map(val).join('')}</div>${O.length ? `<div class="mh-ons">${O.map(([k, n, , , d]) => `<label class="mh-on"><input type="checkbox" role="switch" data-v="${k}" ${v[k] ? 'checked' : ''}><i></i><span><b>${n}</b><small>${d}</small></span></label>`).join('')}</div>` : ''}`; if (V.mode === 'test') paintWho();
}
// danh sách dự thi: cả lớp hoặc bỏ bớt từng em. Chỉ dùng được khi máy có danh sách tài khoản
function paintWho() {
  const { $, esc } = CX, B = $('#mhWho'); if (!B) return; const k = DATA.classes.find((c) => c.k === V.cls[0]), L = k ? DATA.acc.filter((a) => a.k === k.k) : [];
  if (!L.length) { B.innerHTML = `<p class="muted mh-note">${DATA.acc.length ? 'Chọn một lớp ở ô Mời lớp để lập danh sách dự thi.' : 'Máy này chưa có danh sách tài khoản học sinh nên không giới hạn được theo tên.'}</p>`; V.who = null; return; }
  if (!V.who || V.who.k !== k.k) V.who = { k: k.k, on: false, u: new Set(L.map((a) => a.u)) }; B.innerHTML = `<label class="mh-on"><input type="checkbox" role="switch" id="mhWhoOn" ${V.who.on ? 'checked' : ''}><i></i><span><b>Chỉ em trong danh sách được vào</b><small>${V.who.on ? `${V.who.u.size}/${L.length} em được dự thi` : 'Tắt thì em nào có mã phòng cũng vào được'}</small></span></label>${V.who.on ? `<div class="mh-who">${L.map((a) => `<label><input type="checkbox" data-u="${esc(a.u)}" ${V.who.u.has(a.u) ? 'checked' : ''}> ${esc(a.name)}</label>`).join('')}</div>` : ''}`;
}
function change(e) {
  const t = e.target, d = t.dataset; if (t.id === 'mhSj') { V.sj = t.value; return listSets(); }
  if (d.f) { V[d.f] = d.f === 'simple' ? t.checked : d.f === 'n' ? +t.value : t.value; return pickPanel(); } if (t.id === 'mhCls') { V.cls = t.value ? [t.value] : []; return paintWho(); }
  if (t.id === 'mhWhoOn') { V.who.on = t.checked; return paintWho(); } if (d.u) { t.checked ? V.who.u.add(d.u) : V.who.u.delete(d.u); return; }
  if (d.v && V.step === 'cfg') { const f = FIELDS[V.mode].find((x) => x[0] === d.v); V.val[d.v] = t.type === 'checkbox' ? t.checked : f[2] === 'num' ? Math.max(f[4][0], Math.min(f[4][1], Math.round(+t.value) || f[3])) : typeof f[3] === 'number' ? +t.value : t.value; const top = scrollY, foc = d.v; localStorage.setItem(SAVE + V.mode, JSON.stringify({ ...V.val, pw: undefined })); paintCfg(); scrollTo(0, top); const n = document.querySelector(`#mhF [data-v="${foc}"]${t.type === 'radio' ? ':checked' : ''}`); if (n) n.focus({ preventScroll: true }); }
}
function click(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.set) { V.src = DATA.all.find((x) => x.key === d.set); V.tp = V.lv = ''; V.n = 0; const y = CX.$('#mhSets').scrollTop; listSets(); CX.$('#mhSets').scrollTop = y; return; }
  if (d.go) return go(d.go); if (d.how) return guide(d.how); if (d.tag) { V.tag = d.tag; return draw(); } if (d.mode) return pick(d.mode, (b.closest('article') || b).querySelector('.mh-art, .mh-th')); if (b.id === 'mhMake') return make(b);
}
async function make(b) {
  const { $, T, toast } = CX, v = { ...V.val }, m = V.mode; if (m === 'grid') v.scr = v.scr === 'tv'; let L = pool(); if (!L.length) return toast('Không có câu nào khớp với bộ lọc.'); const want = count(); L = V.n && V.n < L.length || L.length > 60 ? pickQs(L, want) : L;
  const tn = {}, qs = L.map((q) => { const x = { ...q }; for (const k of ['_set', '_base', 'okm', 'nom']) delete x[k]; const M = metaOf(q, V.src), t = subjOf({ subject: M.sj }).topics.find((y) => y.id === M.tp); if (V.src.tn && V.src.tn[q.id]) tn[q.id] = V.src.tn[q.id]; else if (t) tn[q.id] = t.n; return x; });
  if (V.who && V.who.on && m === 'test' && !V.who.u.size) return toast('Danh sách dự thi đang trống.'); b.disabled = true;
  try { const r = await T.arena('create', { ...v, opt: v, title: $('#mhTitle').value.trim() || V.src.title, qs, tn, setId: V.src.id || '', mode: m, cls: V.cls, goal: m === 'mastery' ? (+v.goalP || +v.goalN) / 100 : undefined, allow: m === 'test' && V.who && V.who.on ? [...V.who.u] : [] }); V.step = 'mode'; CX.created(r); } catch (e) { b.disabled = false; toast('Không tạo được phòng: ' + e.message); }
}
