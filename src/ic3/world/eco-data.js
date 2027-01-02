// Số liệu kinh tế của đảo: mức thưởng, giá, huy hiệu. Mọi con số nằm ở đây; máy thầy cô (eco.js) và trang học sinh cùng đọc tệp này.
// Đổi giá: sửa ở đây rồi chạy `npm run eco:sim` xem học sinh mất bao lâu mới mua được. Không import gì để máy chủ nạp được.

// Coin nhận từ hoạt động mà máy thầy cô tự xác nhận được. [Coin, tên hiện cho học sinh]
export const RATES = {
  lesson: [50, 'Học xong một bài giảng'], quiz: [50, 'Hoàn thành bài ôn luyện'], task: [100, 'Hoàn thành bài thầy cô giao'], full: [30, 'Đúng hết cả bài'], week: [150, 'Nhiệm vụ tuần: 3 bài học khác nhau'],
  room: [50, 'Bài thực hành thầy cô duyệt'], win: [10, 'Thắng trò chơi cùng bạn'], join: [5, 'Chơi trọn một trận cùng bạn'],
};
export const LEARN = ['lesson', 'quiz', 'task', 'room']; // được đếm cho nhiệm vụ tuần
export const GAME = ['win', 'join']; // nằm trong trần Coin trò chơi mỗi ngày
export const CAP = 50;
export const WEEK_NEED = 3;
export const PASS_HALF = 500; // PASS_HALF: đúng từ một nửa mới tính là hoàn thành
export const GIVE_MAX = 500; // một lần thầy cô tặng tối đa cho mỗi em
export const REASONS = ['Hoàn thành bài tốt', 'Hỗ trợ bạn', 'Tích cực phát biểu', 'Sáng tạo', 'Tiến bộ', 'Làm việc nhóm', 'Hoàn thành nhiệm vụ', 'Hoàn thành dự án nhóm'];

// Đồ mở theo cấp độ: vẫn mở miễn phí khi đủ cấp như trước. Coin chỉ giúp có sớm hơn. Đồ có dấu ✦, đồ Nông trại và huy hiệu Office không bán.
export const PRICES = {
  hair: { afro: 80, undercut: 80, mohawk: 90, pixie: 90, buzz: 90, quiff: 110, wavy: 120, hime: 130, highpony: 150, sidepony: 170, manbun: 180, longbraids: 210, spacebuns: 230, rocker: 250 },
  face: { star: 60, heart: 90, robot: 150 },
  top: { aodai: 150, chef: 150, doctor: 160, ninja: 160, suit: 170, hero: 170, pirate: 170, astro: 180, tank: 160, shirt: 190, blouse: 200, tracksuit: 210, cardigan: 230, vest: 250, yukata: 280, princess: 300, tuxedo: 340, knight: 400, flannel: 170, sailor: 180, hawaii: 200, varsity: 210, puffer: 220, cheongsam: 250, gown: 330 },
  print: { cat: 60, rocket: 60, code: 100 },
  bottom: { tutu: 100, pleated: 130, joggers: 150, longskirt: 250, mini: 110, checkskirt: 170, flare: 200 },
  shoes: { roller: 100, mary: 120, hightop: 150, loafer: 180, glass: 250, slipper: 100, cleats: 130, heels: 140 },
  hat: { chefhat: 100, wizard: 100, dino: 100, grad: 110, crown: 110, pirate: 110, viking: 120, headband: 100, bow: 110, beret: 130, sunhat: 140, cowboy: 150, tiara: 180, royal: 250, bucket: 100, bandana: 110, antlers: 120, fox: 130, catheadset: 140 },
  acc: { heartglass: 50, starglass: 50, medal: 60, halo: 70, blush: 60, earring: 70, pearl: 100, goggles: 110, monocle: 150, freckles: 50, bandaid: 50, vr: 140 },
  back: { guitar: 200, cape: 300, butterfly: 300, fairy: 330, angel: 350, bat: 350, jetpack: 380, dragon: 410, rainbow: 460, bee: 330, teddy: 280, shell: 310, leaf: 430, sword: 460, swan: 520, phoenix: 570, crystal: 650, mecha: 730, neon: 840, starwing: 1000 },
  aura: { hearts: 300, leaves: 300, bubbles: 400, stars: 400, ice: 500, fire: 600, electric: 700, rainbow: 800, galaxy: 1000 },
  hand: { icecream: 80, magnifier: 90, tablet: 100, racket: 100, mic: 110, laptop: 120, torch: 130, wand: 140, trophy: 150, umbrella: 150, bouquet: 170, brush: 190, gamepad: 210, globe: 280, saber: 350, bubbletea: 90, sparkler: 120, camera: 130, skate: 160, rod: 180, robot: 290 },
  ride: { scooter: 600, vintage: 2000, gto: 2300, m6: 2600, mustang: 2900, tesla: 3200, mustang69: 3500, gt500: 4100, hyper: 4700, blade: 5000, pcx: 1000, aerox: 1330, r12: 2000, cloud: 2400, ufo: 4500 },
};
// Đồ chỉ có ở Cửa hàng (mới từ 2.17): [giá, tên, mô tả]
export const SHOP = {
  // từ 2.28: quần áo mới, mặc được cho cả bạn học sinh và thú bông
  top: { bongda: [200, 'Áo bóng đá sọc', 'Áo bóng đá sọc dọc có số'], hoaday: [300, 'Váy hoa nhí', 'Váy hoa nhí có nơ cổ'], yem: [350, 'Yếm jean', 'Yếm jean có túi ngực'], aoni: [350, 'Áo nỉ trơn', 'Áo nỉ bo tay ấm áp'], dobien: [350, 'Bộ đi biển', 'Áo sọc và phao bơi'], giaohang: [450, 'Rùa giao hàng', 'Đồng phục đội Rùa Giao Hàng'], phache: [450, 'Tạp dề pha chế', 'Tạp dề của Quán Rùa'], cuuhoa: [450, 'Lính cứu hoả', 'Áo cứu hoả có vạch phản quang'], phicong: [450, 'Phi công', 'Sơ mi phi công, cầu vai vạch vàng'], yemtho: [500, 'Váy yếm Thỏ Bông', 'Váy yếm có mặt thỏ'], satin: [650, 'Đầm nơ satin', 'Đầm satin bóng có nơ to'], aolam: [300, 'Áo lam', 'Áo lam đi chùa, tay lỡ viền trắng'] },
  bottom: { chaybo: [200, 'Quần chạy bộ', 'Quần chạy bộ hai sọc trắng'], jeanngan: [250, 'Quần jean ngắn', 'Quần jean ngắn lơ vê'], quanbong: [300, 'Quần bóng đá', 'Quần bóng đá cùng bộ áo sọc'] },
  walk: { oaive: [250, 'Oai vệ', 'Ưỡn ngực, sải bước dài'], ronren: [400, 'Rón rén', 'Khom người đi nhẹ từng bước'] },
  bubble: { bacha: [100, 'Bạc hà', 'Bong bóng chat xanh bạc hà'], hongdao: [200, 'Hồng đào', 'Bong bóng chat hồng đào'], may: [300, 'Mây trôi', 'Bong bóng chat có mây'], keosoc: [350, 'Kẹo sọc', 'Bong bóng chat sọc kẹo'], tuyet: [450, 'Tuyết rơi', 'Bong bóng chat có bông tuyết'] },
  bframe: { kep: [150, 'Viền kép', 'Khung chat viền kép'], no: [300, 'Nơ hồng', 'Khung chat có nơ hồng'], la: [350, 'Lá xanh', 'Khung chat có lá'], taimeo: [450, 'Tai mèo', 'Khung chat có tai mèo'], keogay: [500, 'Kẹo gậy', 'Khung chat kẹo gậy'] },
  dice: { xanhbien: [100, 'Xanh biển', 'Xúc xắc xanh biển. Chỉ đổi hình, không đổi may rủi'], dolua: [150, 'Đỏ may mắn', 'Xúc xắc đỏ. Chỉ đổi hình, không đổi may rủi'], gosoi: [250, 'Gỗ sồi', 'Xúc xắc gỗ. Chỉ đổi hình, không đổi may rủi'], duahau: [300, 'Dưa hấu', 'Xúc xắc dưa hấu. Chỉ đổi hình, không đổi may rủi'] },
  hat: { thuythu: [200, 'Mũ thuỷ thủ', 'Mũ thuỷ thủ viền xanh'], kysu: [300, 'Mũ kỹ sư', 'Mũ bảo hộ có đèn'], propeller: [150, 'Mũ chong chóng', 'Chong chóng quay khi em chạy'], turtlecap: [220, 'Mũ mai rùa', 'Mũ mai rùa của Đảo Rùa Đồng'] },
  acc: { khansoc: [80, 'Khăn sọc', 'Khăn quàng sọc'], khantam: [90, 'Khăn tam giác', 'Khăn tam giác thắt cổ'], chuong: [120, 'Chuông đồng', 'Vòng cổ chuông đồng'], roundglass: [60, 'Kính gọng tròn', 'Kính gọng tròn'], pixelglass: [100, 'Kính điểm ảnh', 'Kính điểm ảnh của game thủ'] },
  shoes: { dausua: [450, 'Giày dâu sữa', 'Giày búp bê gắn quả dâu'], comnon: [650, 'Giày cốm non', 'Bốt xanh cốm gắn lá'], lightup: [230, 'Giày phát sáng', 'Đế giày phát sáng'] },
  back: { satchel: [240, 'Cặp đi học', 'Cặp đi học hai quai'], turtlepack: [420, 'Ba lô rùa con', 'Ba lô chú rùa con'] },
  print: { chip: [90, 'Con chip', 'Hình con chip CPU'], turtle: [90, 'Chú rùa', 'Hình chú rùa'] },
  hand: { mouse: [120, 'Chuột máy tính', 'Chuột máy tính'], lantern: [260, 'Đèn lồng ông sao', 'Đèn lồng ông sao'] },
  aura: { pixels: [450, 'Điểm ảnh', 'Điểm ảnh bay quanh chân'], notes: [500, 'Nốt nhạc', 'Nốt nhạc bay quanh chân'] },
  emote: { bow: [100, 'Cúi chào', 'Cúi chào lễ phép'], think: [100, 'Suy nghĩ', 'Đứng nghĩ'], jump: [160, 'Nhảy mừng', 'Nhảy mừng'], spin: [220, 'Xoay vòng', 'Xoay một vòng'], robotd: [280, 'Nhảy rô-bốt', 'Điệu nhảy rô-bốt'] },
  frame: { shell: [120, 'Mai rùa', 'Khung vành mai rùa'], circuit: [200, 'Mạch điện', 'Khung mạch điện'], sunny: [300, 'Nắng vàng', 'Khung nắng vàng'] },
};
// Đồ chỉ thầy cô tặng được
export const GIFT = { frame: { star: 'Ngôi sao' } };
export const EMOTE_NAME = Object.fromEntries(Object.entries(SHOP.emote).map(([k, x]) => [k, x[1]]));
export const NO_ITEM = { shoes: 'sneaker' }; // các loại khác là 'none'

// Thú cưng, phụ kiện thú, nội thất, kiểu nhà (từ 2.18): [giá, tên, mô tả]. Mã trong sổ: pet:cat, pacc:bow, furn:desk, home:tech
// Hai bé đầu vẫn nhận nuôi miễn phí khi đủ cấp như trước; Coin để nuôi thêm hoặc đón sớm hơn.
export const GOODS = {
  pet: {
    shiba: [300, 'Cún Shiba'], cat: [300, 'Mèo con'], rabbit: [350, 'Thỏ tai dài'], husky: [450, 'Chó Husky'], turtle: [500, 'Rùa đồng'], donkey: [500, 'Lừa con'], owl: [550, 'Cú mèo'], penguin: [600, 'Chim cánh cụt'], fox: [650, 'Cáo nhỏ'], slime: [650, 'Slime thạch'], capy: [700, 'Capybara'], deer: [700, 'Nai con'], panda: [800, 'Gấu trúc'], wolf: [800, 'Sói xám'], alpaca: [850, 'Lạc đà Alpaca'], cloud: [900, 'Cừu mây'], pony: [900, 'Ngựa Pony'], ghost: [950, 'Ma nhỏ hiền'], robot: [1000, 'Robot mini'],
    dino: [1200, 'Khủng long con'], kitsune: [1300, 'Hồ ly pha lê'], unicorn: [1500, 'Kỳ lân'], spirit: [1600, 'Hươu ánh trăng'], dragon: [1800, 'Rồng con'], shadow: [1800, 'Sói bóng đêm'], phoenix: [2000, 'Phượng hoàng'],
  },
  pacc: { bow: [50, 'Nơ đỏ'], bell: [60, 'Vòng cổ chuông'], party: [70, 'Mũ sinh nhật'], scarf: [80, 'Khăn len'], glasses: [80, 'Kính tròn'], flower: [90, 'Vòng hoa'], cap: [100, 'Mũ lưỡi trai'], nonla: [120, 'Nón lá nhỏ'], phones: [150, 'Tai nghe'], pack: [180, 'Ba lô nhỏ'], cape: [200, 'Áo choàng'], crown: [250, 'Vương miện'] },
  furn: {
    bed: [200, 'Giường ngủ'], desk: [150, 'Bàn học'], lamp: [60, 'Đèn bàn'], rug: [90, 'Thảm tròn'], plant: [70, 'Chậu cây'], shelf: [160, 'Tủ sách'], pc: [250, 'Bộ máy tính'], wardrobe: [180, 'Tủ quần áo'], sofa: [220, 'Ghế sofa'], tv: [260, 'TV màn hình lớn'], aquarium: [300, 'Bể cá'], piano: [400, 'Đàn piano'], telescope: [320, 'Kính thiên văn'], arcade: [380, 'Máy game thùng'], trophycase: [300, 'Tủ kính trưng bày'], chandelier: [350, 'Đèn chùm pha lê'],
    chair: [60, 'Ghế học'], laptop: [150, 'Laptop'], monitor: [120, 'Màn hình'], keymouse: [50, 'Bàn phím và chuột'], books: [40, 'Chồng sách'], note: [80, 'Bảng ghi chú'], clock: [60, 'Đồng hồ treo'], cube: [110, 'Giá sách ô vuông'], pillow: [40, 'Gối ôm'], curtain: [90, 'Rèm cửa'], nightlamp: [70, 'Đèn ngủ mặt trăng'], rugsq: [90, 'Thảm chữ nhật'], rugturtle: [150, 'Thảm mai rùa'],
    table: [110, 'Bàn trà'], armchair: [150, 'Ghế bành'], beanbag: [110, 'Ghế lười'], floorlamp: [110, 'Đèn cây'], painting: [80, 'Tranh phong cảnh'], wallshelf: [70, 'Kệ treo tường'], palm: [120, 'Cây cọ cảnh'], flowerpot: [40, 'Chậu hoa nhỏ'], globe: [90, 'Quả địa cầu'], guitar: [140, 'Đàn guitar'], lantern: [90, 'Đèn lồng ông sao'], led: [80, 'Dải đèn LED'],
    petbed: [100, 'Giường thú cưng'], petbowl: [40, 'Bát ăn'], pettoy: [40, 'Bóng và xương'], pethouse: [220, 'Nhà thú cưng'], petmat: [60, 'Thảm nằm cho bé'], cattree: [200, 'Cây leo cho mèo'],
    postcpu: [60, 'Poster CPU'], postnet: [60, 'Poster mạng Internet'], postkey: [60, 'Poster phím tắt'], modelcpu: [140, 'Mô hình CPU'], modelgpu: [180, 'Mô hình card đồ hoạ'], modelmobo: [160, 'Mô hình bo mạch chủ'],
  },
  home: { pastel: [400, 'Nhà kẹo ngọt'], modern: [500, 'Nhà hiện đại'], tech: [800, 'Nhà công nghệ'], tree: [900, 'Nhà trên cây'] },
};
export const MULTI_MAX = 8; // số cái tối đa của mỗi loại nội thất
export const multi = (key) => /^furn:/.test(key); // loại mua được nhiều cái

// giá của một món, 0 = không bán
export const priceOf = (key) => { const P = String(key).split(':'), [c, id] = P; if (P.length !== 2) return 0; /* khoá thừa phần đuôi: không nhận, kẻo trừ tiền cho món không dùng được */ const g = Object.hasOwn(GOODS, c) && GOODS[c]; if (g) return (Object.hasOwn(g, id) && g[id][0]) || 0; const o = Object.hasOwn(SHOP, c) && SHOP[c], p = Object.hasOwn(PRICES, c) && PRICES[c]; return (o && Object.hasOwn(o, id) && o[id][0]) || (p && Object.hasOwn(p, id) && p[id]) || 0; };
export const isGift = (key) => { const P = String(key).split(':'), [c, id] = P; return P.length === 2 && !!(Object.hasOwn(GIFT, c) && Object.hasOwn(GIFT[c], id)); };
// món phải sở hữu mới được mặc (đồ theo cấp thì máy thầy cô không biết XP nên không kiểm được ở đây)
export const needOwn = (c, id) => !!((Object.hasOwn(SHOP, c) && Object.hasOwn(SHOP[c], id)) || isGift(c + ':' + id));

// Huy hiệu mới. auto: máy thầy cô tự trao khi đủ điều kiện; room: trao khi thầy cô duyệt bài thực hành đạt mức; còn lại do thầy cô trao
export const BADGES = {
  explorer: ['Nhà khám phá', 'Học xong 5 bài giảng', 'auto'], citizen: ['Công dân số', 'Đạt từ 700 điểm chủ đề Công dân số', 'auto'], rgb: ['Chuyên gia RGB', 'Thi pha màu từ 5 câu, giống trung bình từ 95%', 'auto'], bell: ['Chuông vàng', 'Trụ lại tới câu cuối trận Rung chuông vàng từ 10 câu, từ 5 bạn', 'auto'], champion: ['Nhà vô địch kiến thức', 'Hạng nhất một trận Đấu trường có từ 3 bạn', 'auto'],
  word: ['Chuyên gia Word', 'Thi thử MOS Word từ 800 điểm, thầy cô duyệt', 'room'], excel: ['Bậc thầy Excel', 'Thi thử MOS Excel từ 800 điểm, thầy cô duyệt', 'room'], ppt: ['Nhà thiết kế PowerPoint', 'Thi thử MOS PowerPoint từ 800 điểm, thầy cô duyệt', 'room'], tech: ['Kỹ thuật viên máy tính', 'Bài lắp ráp máy tính từ 800 điểm, thầy cô duyệt', 'room'],
  coder: ['Lập trình viên nhí', 'Thầy cô trao khi em có sản phẩm lập trình tốt', 'gv'], helper: ['Người hỗ trợ bạn bè', 'Thầy cô trao khi em giúp bạn', 'gv'], maker: ['Nhà sáng tạo', 'Thầy cô trao cho ý tưởng sáng tạo', 'gv'], captain: ['Đội trưởng xuất sắc', 'Thầy cô trao cho bạn dẫn dắt nhóm tốt', 'gv'],
};
