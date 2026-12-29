// 10 dự án C++. Cách viết giống kho-py.js.
export const CPP = [
  { id: 'cpp-may-tinh', app: 'cpp', lv: 1, t: 'Máy tính khoa học', mo: 'Bốn phép tính, luỹ thừa và căn bậc hai.', kn: ['cin cout', 'if', 'cmath'], vao: '2 ^ 10',
    chuyen: 'Máy tính trên bàn của thầy cô có thêm phím căn và luỹ thừa. Em viết một chiếc như vậy bằng C++.',
    b: [
      { t: 'Đọc một phép cộng', g: 'Đọc `a`, dấu phép tính và `b` trên một dòng như `3 + 4`. In tổng của hai số.', h: ['`double a, b; char p; cin >> a >> p >> b;`'], c: [['3 + 4', '7'], ['1.5 + 2', '3.5']] },
      { t: 'Bốn phép tính', g: 'Dùng `if` hoặc `switch` cho `+ - * /`. Chia cho 0 thì in `Khong chia duoc cho 0`.', h: ['`switch (p) { case \'+\': … break; … }`', 'Quên `break` thì chương trình chạy luôn sang trường hợp sau.'], c: [['9 - 4', '5'], ['6 * 7', '42'], ['9 / 2', '4.5'], ['5 / 0', 'Khong chia duoc cho 0']], can: /\bif\b|\bswitch\b/ },
      { t: 'Luỹ thừa', g: 'Dấu `^` tính luỹ thừa bằng hàm `pow(a, b)`.', h: ['Thêm `#include <cmath>`.'], c: [['2 ^ 10', '1024'], ['3 ^ 2', '9']] },
      { t: 'Căn bậc hai', g: 'Nhập dạng `0 c 16` thì in căn bậc hai của số thứ hai. Số âm thì in `Khong co can`.', h: ['Hàm `sqrt(b)`. Kiểm tra `b < 0` trước.'], c: [['0 c 16', '4'], ['0 c -9', 'Khong co can']] },
    ], ma: `1|#include <iostream>
3|#include <cmath>
1|using namespace std;
1|
1|int main() {
1|    double a, b;
1|    char p;
1|    cin >> a >> p >> b;
1-1|    cout << a + b << endl;
2|    switch (p) {
2|        case '+': cout << a + b << endl; break;
2|        case '-': cout << a - b << endl; break;
2|        case '*': cout << a * b << endl; break;
2|        case '/':
2|            if (b == 0) cout << "Khong chia duoc cho 0" << endl;
2|            else cout << a / b << endl;
2|            break;
3|        case '^': cout << pow(a, b) << endl; break;
4|        case 'c':
4|            if (b < 0) cout << "Khong co can" << endl;
4|            else cout << sqrt(b) << endl;
4|            break;
2|    }
1|    return 0;
1|}` },
  { id: 'cpp-quan-ly-diem', app: 'cpp', lv: 1, t: 'Quản lý điểm học sinh', mo: 'Nhập điểm cả tổ, tìm cao nhất và trung bình.', kn: ['mảng', 'for', 'max'], vao: '4\n7 9 6 8',
    chuyen: 'Tổ trưởng phải tổng hợp điểm mỗi tuần. Mảng giúp em giữ nhiều con số trong một cái tên.',
    b: [
      { t: 'Đọc điểm vào mảng', g: 'Đọc `n` rồi đọc `n` điểm vào mảng. In lại các điểm trên một dòng, cách nhau dấu cách.', h: ['`double d[50];` đủ chỗ cho 50 bạn.', 'Dùng hai vòng `for`: một để đọc, một để in.'], c: [['3\n7 8 9', '7 8 9']], can: /\[/ },
      { t: 'Điểm trung bình', g: 'In thêm `Trung binh: ` và điểm trung bình.', h: ['Cộng dồn vào `tong`, bắt đầu từ 0.'], c: [['4\n7 9 6 8', 'Trung binh: 7.5'], ['2\n5 6', 'Trung binh: 5.5']] },
      { t: 'Điểm cao nhất', g: 'In `Cao nhat: ` và điểm lớn nhất.', h: ['Giả sử điểm đầu tiên là lớn nhất, rồi so với từng điểm còn lại.'], c: [['4\n7 9 6 8', 'Cao nhat: 9'], ['1\n3', 'Cao nhat: 3']] },
      { t: 'Đếm số bạn đạt', g: 'In `So ban dat: ` và số bạn có điểm từ 5 trở lên.', h: ['Tạo biến đếm, gặp điểm từ 5 thì cộng 1.'], c: [['5\n4 5 9 2 7', 'So ban dat: 3'], ['2\n1 2', 'So ban dat: 0']] },
    ], ma: `1|#include <iostream>
1|using namespace std;
1|
1|int main() {
1|    int n;
1|    double d[50];
1|    cin >> n;
1|    for (int i = 0; i < n; i++) cin >> d[i];
1|    for (int i = 0; i < n; i++) cout << d[i] << " ";
1|    cout << endl;
2|    double tong = 0;
2|    for (int i = 0; i < n; i++) tong += d[i];
2|    cout << "Trung binh: " << tong / n << endl;
3|    double cao = d[0];
3|    for (int i = 1; i < n; i++) if (d[i] > cao) cao = d[i];
3|    cout << "Cao nhat: " << cao << endl;
4|    int dat = 0;
4|    for (int i = 0; i < n; i++) if (d[i] >= 5) dat++;
4|    cout << "So ban dat: " << dat << endl;
1|    return 0;
1|}` },
  { id: 'cpp-atm', app: 'cpp', lv: 2, t: 'Máy ATM mô phỏng', mo: 'Kiểm tra mã PIN, rút và gửi tiền giả lập.', kn: ['while', 'if', 'biến'], vao: '1234\nrut 50000\ngui 20000\nxem\nthoat',
    chuyen: 'Máy ATM hỏi mã PIN rồi mới cho rút tiền. Bản mô phỏng này dùng tiền giả lập, không nối với ngân hàng nào.',
    b: [
      { t: 'Hỏi mã PIN', g: 'Mã đúng là 1234. Đúng thì in `Xin chao`, sai thì in `Sai ma PIN`.', h: ['Đọc mã vào biến kiểu `int` rồi so sánh bằng `==`.'], c: [['1234\nthoat', 'Xin chao'], ['1111\n2222\n3333', 'Sai ma PIN']] },
      { t: 'Sai ba lần thì khoá', g: 'Cho nhập tối đa ba lần. Sai cả ba thì in `The da bi khoa` và dừng.', h: ['`for (int lan = 1; lan <= 3; lan++)`', 'Đúng thì đánh dấu `bool dung = true;` rồi `break`.'], c: [['1111\n1234\nthoat', 'Sai ma PIN', 'Xin chao'], ['1\n2\n3', 'The da bi khoa']] },
      { t: 'Rút và gửi tiền', g: 'Số dư đầu là 100000. Lệnh `rut 50000` và `gui 20000` thay đổi số dư, lệnh `xem` in `So du: ` và số tiền, `thoat` thì dừng.', h: ['Đọc lệnh vào `string lenh`, thêm `#include <string>`.', 'Lệnh rút và gửi đọc thêm một số tiền.'], c: [['1234\nrut 50000\ngui 20000\nxem\nthoat', 'So du: 70000']], can: /\bwhile\b/ },
      { t: 'Không cho rút quá số dư', g: 'Rút nhiều hơn số dư thì in `Khong du tien`, số dư giữ nguyên.', h: ['So sánh trước khi trừ.'], c: [['1234\nrut 900000\nxem\nthoat', 'Khong du tien', 'So du: 100000']] },
    ], ma: `1|#include <iostream>
3|#include <string>
1|using namespace std;
1|
1|int main() {
1|    int pin;
2|    bool dung = false;
1-1|    cin >> pin;
1-1|    if (pin == 1234) cout << "Xin chao" << endl;
1-1|    else cout << "Sai ma PIN" << endl;
2|    for (int lan = 1; lan <= 3; lan++) {
2|        cin >> pin;
2|        if (pin == 1234) { dung = true; break; }
2|        cout << "Sai ma PIN" << endl;
2|    }
2|    if (!dung) {
2|        cout << "The da bi khoa" << endl;
2|        return 0;
2|    }
2|    cout << "Xin chao" << endl;
3|    int soDu = 100000, tien;
3|    string lenh;
3|    while (cin >> lenh && lenh != "thoat") {
3|        if (lenh == "rut") {
3|            cin >> tien;
4|            if (tien > soDu) cout << "Khong du tien" << endl;
4|            else soDu -= tien;
3-3|            soDu -= tien;
3|        } else if (lenh == "gui") {
3|            cin >> tien;
3|            soDu += tien;
3|        } else if (lenh == "xem") {
3|            cout << "So du: " << soDu << endl;
3|        }
3|    }
1|    return 0;
1|}` },
  { id: 'cpp-cua-hang', app: 'cpp', lv: 2, t: 'Quản lý cửa hàng', mo: 'Dùng struct lưu mặt hàng và tính hoá đơn.', kn: ['struct', 'vector', 'for'], vao: '2\nBut 5000 3\nVo 12000 2',
    chuyen: 'Mỗi mặt hàng có tên, giá và số lượng. `struct` gói ba thứ đó lại thành một.',
    b: [
      { t: 'Tạo kiểu Mặt hàng', g: 'Viết `struct Hang` gồm `string ten; int gia; int sl;`. Đọc một mặt hàng và in dạng `But 5000 x 3`.', h: ['Kết thúc struct phải có dấu chấm phẩy.'], c: [['1\nBut 5000 3', 'But 5000 x 3']], can: /struct/ },
      { t: 'Nhiều mặt hàng', g: 'Đọc `n` rồi đọc `n` mặt hàng vào `vector<Hang>`. In từng mặt hàng.', h: ['`vector<Hang> ds(n);` rồi `for (auto &h : ds) cin >> …`'], c: [['2\nBut 5000 3\nVo 12000 2', 'But 5000 x 3', 'Vo 12000 x 2']], can: /vector|\[/ },
      { t: 'Tính hoá đơn', g: 'In `Tong: ` và tổng tiền cả hoá đơn.', h: ['Mỗi món: giá nhân số lượng.'], c: [['2\nBut 5000 3\nVo 12000 2', 'Tong: 39000']] },
      { t: 'Giảm giá', g: 'Hoá đơn từ 100000 trở lên được giảm 10%. In `Phai tra: ` và số tiền sau giảm.', h: ['Dùng số nguyên: `tong * 9 / 10`.'], c: [['1\nCap 200000 1', 'Phai tra: 180000'], ['1\nBut 5000 1', 'Phai tra: 5000']] },
    ], ma: `1|#include <iostream>
1|#include <string>
2|#include <vector>
1|using namespace std;
1|
1|struct Hang {
1|    string ten;
1|    int gia;
1|    int sl;
1|};
1|
1|int main() {
1|    int n;
1|    cin >> n;
1-1|    Hang h;
1-1|    cin >> h.ten >> h.gia >> h.sl;
1-1|    cout << h.ten << " " << h.gia << " x " << h.sl << endl;
2|    vector<Hang> ds(n);
2|    for (auto &h : ds) cin >> h.ten >> h.gia >> h.sl;
2|    for (auto &h : ds) cout << h.ten << " " << h.gia << " x " << h.sl << endl;
3|    int tong = 0;
3|    for (auto &h : ds) tong += h.gia * h.sl;
3|    cout << "Tong: " << tong << endl;
4|    int tra = tong;
4|    if (tong >= 100000) tra = tong * 9 / 10;
4|    cout << "Phai tra: " << tra << endl;
1|    return 0;
1|}` },
  { id: 'cpp-ve-phim', app: 'cpp', lv: 2, t: 'Đặt vé xem phim', mo: 'Vẽ sơ đồ ghế, đánh dấu ghế đã đặt.', kn: ['mảng 2 chiều', 'char', 'hàm'], vao: 'A1\nB3\nA1\nX',
    chuyen: 'Rạp chiếu phim của trường có 3 hàng, mỗi hàng 5 ghế. Em làm quầy bán vé tự động.',
    b: [
      { t: 'Vẽ sơ đồ ghế', g: 'Tạo mảng `char ghe[3][5]` toàn dấu `.` rồi in ba hàng, trước mỗi hàng có chữ `A`, `B`, `C`. Ví dụ `A .....`.', h: ['Hai vòng `for` lồng nhau.', 'Chữ của hàng thứ i là `char(\'A\' + i)`.'], c: [['X', 'A .....', 'B .....', 'C .....']], can: /\[\s*3\s*\]|\[\s*\w+\s*\]\s*\[/ },
      { t: 'Đặt ghế', g: 'Đọc mã ghế như `B3`, đổi ghế đó thành `x` rồi in lại sơ đồ. Gặp `X` thì dừng.', h: ['Hàng là `ma[0] - \'A\'`, cột là `ma[1] - \'1\'`.'], c: [['B3\nX', 'B ..x..'], ['A1\nA2\nX', 'A xx...']] },
      { t: 'Ghế đã có người', g: 'Ghế đã đặt thì in `Ghe da co nguoi`.', h: ['Kiểm tra ô trong mảng có phải `x` không.'], c: [['A1\nA1\nX', 'Ghe da co nguoi']] },
      { t: 'Sai mã và đếm vé', g: 'Mã không có trong rạp thì in `Khong co ghe nay`. Khi dừng, in `Da ban: ` và số vé.', h: ['Hàng phải từ 0 tới 2, cột từ 0 tới 4.'], c: [['D9\nA1\nB2\nX', 'Khong co ghe nay', 'Da ban: 2']] },
    ], ma: `1|#include <iostream>
1|#include <string>
1|using namespace std;
1|
1|char ghe[3][5];
1|
1|void ve() {
1|    for (int i = 0; i < 3; i++) {
1|        cout << char('A' + i) << " ";
1|        for (int j = 0; j < 5; j++) cout << ghe[i][j];
1|        cout << endl;
1|    }
1|}
1|
1|int main() {
1|    for (int i = 0; i < 3; i++)
1|        for (int j = 0; j < 5; j++) ghe[i][j] = '.';
1|    ve();
2|    string ma;
4|    int ban = 0;
2|    while (cin >> ma && ma != "X") {
2|        int h = ma[0] - 'A', c = ma[1] - '1';
4|        if (h < 0 || h > 2 || c < 0 || c > 4) {
4|            cout << "Khong co ghe nay" << endl;
4|            continue;
4|        }
3|        if (ghe[h][c] == 'x') {
3|            cout << "Ghe da co nguoi" << endl;
3|            continue;
3|        }
2|        ghe[h][c] = 'x';
4|        ban++;
2|        ve();
2|    }
4|    cout << "Da ban: " << ban << endl;
1|    return 0;
1|}` },
  { id: 'cpp-bai-giu-xe', app: 'cpp', lv: 2, t: 'Bãi giữ xe', mo: 'Ghi xe vào, xe ra và tính tiền theo giờ.', kn: ['map', 'string', 'phép tính'], vao: 'vao 59A1 7\nvao 59B2 8\nra 59A1 11\ndem\nthoat',
    chuyen: 'Bác bảo vệ ghi biển số bằng bút, đến giờ tan trường thì tìm rất lâu. `map` tìm biển số trong tích tắc.',
    b: [
      { t: 'Xe vào bãi', g: 'Lệnh `vao 59A1 7` nghĩa là xe 59A1 vào lúc 7 giờ. Lưu lại rồi in `Da nhan 59A1`. Lệnh `thoat` thì dừng.', h: ['`map<string, int> bai;` rồi `bai[bien] = gio;`'], c: [['vao 59A1 7\nthoat', 'Da nhan 59A1']], can: /map|vector|\[/ },
      { t: 'Đếm xe', g: 'Lệnh `dem` in `So xe: ` và số xe đang giữ.', h: ['`bai.size()` cho biết có mấy mục.'], c: [['vao A 7\nvao B 8\ndem\nthoat', 'So xe: 2']] },
      { t: 'Xe ra và tính tiền', g: 'Lệnh `ra 59A1 11`: tiền bằng số giờ gửi nhân 2000. In `Tien: ` và số tiền, rồi xoá xe khỏi bãi.', h: ['Số giờ = giờ ra trừ giờ vào.', '`bai.erase(bien);`'], c: [['vao 59A1 7\nra 59A1 11\ndem\nthoat', 'Tien: 8000', 'So xe: 0']] },
      { t: 'Không tìm thấy xe', g: 'Xe không có trong bãi thì in `Khong thay xe`.', h: ['`bai.count(bien) == 0` nghĩa là không có.'], c: [['ra ZZZ 9\nthoat', 'Khong thay xe'], ['vao A 7\nra A 8\nra A 9\nthoat', 'Tien: 2000', 'Khong thay xe']] },
    ], ma: `1|#include <iostream>
1|#include <map>
1|#include <string>
1|using namespace std;
1|
1|int main() {
1|    map<string, int> bai;
1|    string lenh, bien;
1|    int gio;
1|    while (cin >> lenh && lenh != "thoat") {
1|        if (lenh == "vao") {
1|            cin >> bien >> gio;
1|            bai[bien] = gio;
1|            cout << "Da nhan " << bien << endl;
1|        }
2|        if (lenh == "dem") cout << "So xe: " << bai.size() << endl;
3|        if (lenh == "ra") {
3|            cin >> bien >> gio;
4|            if (bai.count(bien) == 0) {
4|                cout << "Khong thay xe" << endl;
4|                continue;
4|            }
3|            cout << "Tien: " << (gio - bai[bien]) * 2000 << endl;
3|            bai.erase(bien);
3|        }
1|    }
1|    return 0;
1|}` },
  { id: 'cpp-caro', app: 'cpp', lv: 4, t: 'Cờ ca rô 3 × 3', mo: 'Hai người chơi, máy xét thắng thua.', kn: ['mảng 2 chiều', 'hàm', 'thuật toán'], vao: '1 1\n0 0\n0 2\n2 0\n1 2\n1 0',
    chuyen: 'Hai bạn thay nhau đánh X và O. Phần khó nhất là dạy máy nhìn ra ai thắng.',
    b: [
      { t: 'Vẽ bàn cờ', g: 'Tạo bàn cờ 3 × 3 toàn dấu `.` rồi in ra ba dòng.', h: ['Viết hàm `void ve()` để dùng lại nhiều lần.'], c: [['', '...', '...', '...']], can: /void\s+\w+\s*\(/ },
      { t: 'Thay nhau đánh', g: 'Đọc hàng và cột (từ 0 tới 2). X đi trước, sau đó tới O. Mỗi nước vẽ lại bàn cờ. Hết dữ liệu thì dừng.', h: ['`char luot = \'X\';` rồi đổi sau mỗi nước.', '`luot = (luot == \'X\') ? \'O\' : \'X\';`'], c: [['1 1\n0 0', '.X.', 'O..', '.X.']] },
      { t: 'Ô đã có quân', g: 'Đánh vào ô có quân thì in `O nay da co quan`, lượt không đổi.', h: ['Kiểm tra trước, dùng `continue`.'], c: [['0 0\n0 0\n1 1', 'O nay da co quan', 'X..', '.O.']] },
      { t: 'Xét thắng', g: 'Khi có ba quân thẳng hàng (ngang, dọc, chéo), in `X thang` hoặc `O thang` và dừng.', h: ['Viết hàm `bool thang(char q)` kiểm tra tám đường.', 'Ba hàng, ba cột và hai đường chéo.'], c: [['0 0\n1 0\n0 1\n1 1\n0 2', 'X thang'], ['0 0\n0 2\n0 1\n1 1\n2 2\n2 0', 'O thang'], ['0 0\n0 1\n1 1\n0 2\n2 2', 'X thang'], ['0 0\n0 1\n1 0\n1 1\n2 0', 'X thang']], can: /bool\s+\w+\s*\(|&&/ },
    ], ma: `1|#include <iostream>
1|using namespace std;
1|
1|char b[3][3];
1|
1|void ve() {
1|    for (int i = 0; i < 3; i++) {
1|        for (int j = 0; j < 3; j++) cout << b[i][j];
1|        cout << endl;
1|    }
1|}
1|
4|bool thang(char q) {
4|    for (int i = 0; i < 3; i++) {
4|        if (b[i][0] == q && b[i][1] == q && b[i][2] == q) return true;
4|        if (b[0][i] == q && b[1][i] == q && b[2][i] == q) return true;
4|    }
4|    if (b[0][0] == q && b[1][1] == q && b[2][2] == q) return true;
4|    return b[0][2] == q && b[1][1] == q && b[2][0] == q;
4|}
4|
1|int main() {
1|    for (int i = 0; i < 3; i++)
1|        for (int j = 0; j < 3; j++) b[i][j] = '.';
1|    ve();
2|    char luot = 'X';
2|    int h, c;
2|    while (cin >> h >> c) {
3|        if (b[h][c] != '.') {
3|            cout << "O nay da co quan" << endl;
3|            continue;
3|        }
2|        b[h][c] = luot;
2|        ve();
4|        if (thang(luot)) {
4|            cout << luot << " thang" << endl;
4|            break;
4|        }
2|        luot = (luot == 'X') ? 'O' : 'X';
2|    }
1|    return 0;
1|}` },
  { id: 'cpp-thu-vien', app: 'cpp', lv: 3, t: 'Quản lý thư viện', mo: 'Danh sách sách, tìm theo mã, sắp theo năm.', kn: ['struct', 'vector', 'sort'], vao: '3\nTH1 TinHoc6 2021\nVL2 VatLy7 2019\nTO3 Toan8 2023\nVL2',
    chuyen: 'Thư viện trường có hàng nghìn cuốn. Máy tính tìm sách nhanh nhờ mã sách và nhờ sắp xếp.',
    b: [
      { t: 'Nhập sách', g: 'Đọc `n` rồi `n` cuốn, mỗi cuốn gồm mã, tên (không dấu cách) và năm. In `Da nhap: ` và số sách.', h: ['Dùng `struct Sach { string ma, ten; int nam; };`'], c: [['1\nTH1 TinHoc6 2021\nTH1', 'Da nhap: 1']], can: /struct/ },
      { t: 'Tìm theo mã', g: 'Đọc một mã sách. Tìm thấy thì in `Tim thay: ` và tên sách, không thì in `Khong co`.', h: ['Duyệt cả danh sách, gặp mã trùng thì nhớ lại.'], c: [['2\nA x1 2000\nB x2 2001\nB', 'Tim thay: x2'], ['1\nA x1 2000\nC', 'Khong co']] },
      { t: 'Sắp theo năm', g: 'In danh sách từ cũ tới mới, mỗi dòng gồm năm và tên, ví dụ `2019 VatLy7`.', h: ['`sort(ds.begin(), ds.end(), soSanh);` cần `#include <algorithm>`.', '`bool cu(const Sach &a, const Sach &b) { return a.nam < b.nam; }`'], c: [['3\nTH1 TinHoc6 2021\nVL2 VatLy7 2019\nTO3 Toan8 2023\nVL2', '2019 VatLy7', '2021 TinHoc6', '2023 Toan8']] },
      { t: 'Đếm sách mới', g: 'In `Sach tu 2020: ` và số cuốn xuất bản từ năm 2020.', h: ['Một biến đếm và một `if`.'], c: [['3\nTH1 a 2021\nVL2 b 2019\nTO3 c 2020\nX', 'Sach tu 2020: 2']] },
    ], ma: `1|#include <iostream>
1|#include <string>
1|#include <vector>
3|#include <algorithm>
1|using namespace std;
1|
1|struct Sach {
1|    string ma, ten;
1|    int nam;
1|};
1|
3|bool cu(const Sach &a, const Sach &b) {
3|    return a.nam < b.nam;
3|}
3|
1|int main() {
1|    int n;
1|    cin >> n;
1|    vector<Sach> ds(n);
1|    for (auto &s : ds) cin >> s.ma >> s.ten >> s.nam;
1|    cout << "Da nhap: " << ds.size() << endl;
2|    string ma, thay = "";
2|    cin >> ma;
2|    for (auto &s : ds) if (s.ma == ma) thay = s.ten;
2|    if (thay != "") cout << "Tim thay: " << thay << endl;
2|    else cout << "Khong co" << endl;
3|    sort(ds.begin(), ds.end(), cu);
3|    for (auto &s : ds) cout << s.nam << " " << s.ten << endl;
4|    int moi = 0;
4|    for (auto &s : ds) if (s.nam >= 2020) moi++;
4|    cout << "Sach tu 2020: " << moi << endl;
1|    return 0;
1|}` },
  { id: 'cpp-tien-dien', app: 'cpp', lv: 2, t: 'Tính tiền điện', mo: 'Tính theo bậc thang như hoá đơn thật.', kn: ['if', 'hàm', 'bậc thang'], vao: '0 150',
    chuyen: 'Hoá đơn điện tính giá tăng dần theo từng bậc. Dự án dùng giá minh hoạ cho dễ tính: 50 số đầu giá 2000, 50 số tiếp giá 2200, từ số 101 giá 2500.',
    b: [
      { t: 'Tính số điện đã dùng', g: 'Đọc chỉ số cũ và chỉ số mới, in `So dien: ` và hiệu của chúng.', h: ['Mới trừ cũ.'], c: [['100 150', 'So dien: 50'], ['0 30', 'So dien: 30']] },
      { t: 'Bậc một', g: 'In `Tien: ` cho trường hợp dùng tối đa 50 số, mỗi số 2000 đồng.', h: ['Số điện nhân 2000.'], c: [['0 30', 'Tien: 60000'], ['100 150', 'Tien: 100000']] },
      { t: 'Bậc hai và bậc ba', g: 'Số thứ 51 tới 100 giá 2200, từ số 101 giá 2500. Mỗi số chỉ tính theo bậc của nó.', h: ['Dùng 60 số: 50 số đầu giá 2000, 10 số sau giá 2200.', 'Từ 101 số: `50*2000 + 50*2200 + (so-100)*2500`.'], c: [['0 60', 'Tien: 122000'], ['0 150', 'Tien: 335000'], ['0 100', 'Tien: 210000']], can: /\bif\b|min\s*\(/ },
      { t: 'Báo nhập sai', g: 'Chỉ số mới nhỏ hơn chỉ số cũ thì in `Chi so khong hop le` và không tính tiền.', h: ['Kiểm tra ngay sau khi đọc, rồi `return 0;`'], c: [['200 100', 'Chi so khong hop le'], ['0 10', 'Tien: 20000']], khong: [['200 100', 'Tien']] },
    ], ma: `1|#include <iostream>
1|using namespace std;
1|
1|int main() {
1|    int cu, moi;
1|    cin >> cu >> moi;
4|    if (moi < cu) {
4|        cout << "Chi so khong hop le" << endl;
4|        return 0;
4|    }
1|    int so = moi - cu;
1|    cout << "So dien: " << so << endl;
2|    int tien;
2-2|    tien = so * 2000;
3|    if (so <= 50) tien = so * 2000;
3|    else if (so <= 100) tien = 50 * 2000 + (so - 50) * 2200;
3|    else tien = 50 * 2000 + 50 * 2200 + (so - 100) * 2500;
2|    cout << "Tien: " << tien << endl;
1|    return 0;
1|}` },
  { id: 'cpp-kho-hang', app: 'cpp', lv: 3, t: 'Quản lý kho hàng', mo: 'Lớp KhoHang biết nhập, xuất và báo sắp hết.', kn: ['class', 'map', 'phương thức'], vao: 'nhap But 20\nxuat But 15\nsaphet\nthoat',
    chuyen: 'Kho dụng cụ của trường cần biết món nào sắp hết để đặt thêm. Lớp trong C++ gói dữ liệu và việc làm vào một chỗ.',
    b: [
      { t: 'Lớp kho hàng', g: 'Viết `class KhoHang` có hàm `nhap(ten, sl)`. Lệnh `nhap But 20` cộng vào kho rồi in `But: 20`. Lệnh `thoat` thì dừng.', h: ['Dữ liệu để `private`, hàm để `public`.', '`map<string, int> kho;` bắt đầu từ 0 cho tên mới.'], c: [['nhap But 20\nnhap But 5\nthoat', 'But: 20', 'But: 25']], can: /class\s+\w+/ },
      { t: 'Xuất kho', g: 'Lệnh `xuat But 15` trừ đi rồi in số còn lại.', h: ['Viết hàm `xuat` giống `nhap` nhưng trừ.'], c: [['nhap But 20\nxuat But 15\nthoat', 'But: 20', 'But: 5']] },
      { t: 'Không đủ hàng', g: 'Xuất nhiều hơn số đang có thì in `Khong du hang`.', h: ['So sánh trước khi trừ.'], c: [['nhap But 3\nxuat But 9\nthoat', 'Khong du hang'], ['xuat Vo 1\nthoat', 'Khong du hang']] },
      { t: 'Báo sắp hết', g: 'Lệnh `saphet` in `Sap het: ` và tên từng món còn dưới 10.', h: ['`for (auto &m : kho) if (m.second < 10) …`'], c: [['nhap But 20\nnhap Vo 4\nsaphet\nthoat', 'Sap het: Vo']], khong: [['nhap But 20\nnhap Vo 4\nsaphet\nthoat', 'Sap het: But']] },
    ], ma: `1|#include <iostream>
1|#include <map>
1|#include <string>
1|using namespace std;
1|
1|class KhoHang {
1|    map<string, int> kho;
1|public:
1|    void nhap(string ten, int sl) {
1|        kho[ten] += sl;
1|        cout << ten << ": " << kho[ten] << endl;
1|    }
2|    void xuat(string ten, int sl) {
3|        if (sl > kho[ten]) {
3|            cout << "Khong du hang" << endl;
3|            return;
3|        }
2|        kho[ten] -= sl;
2|        cout << ten << ": " << kho[ten] << endl;
2|    }
4|    void sapHet() {
4|        for (auto &m : kho)
4|            if (m.second < 10) cout << "Sap het: " << m.first << endl;
4|    }
1|};
1|
1|int main() {
1|    KhoHang k;
1|    string lenh, ten;
1|    int sl;
1|    while (cin >> lenh && lenh != "thoat") {
4|        if (lenh == "saphet") {
4|            k.sapHet();
4|            continue;
4|        }
1|        cin >> ten >> sl;
1|        if (lenh == "nhap") k.nhap(ten, sl);
2|        if (lenh == "xuat") k.xuat(ten, sl);
1|    }
1|    return 0;
1|}` },
];
