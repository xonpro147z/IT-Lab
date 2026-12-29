// 12 dự án Python. Mỗi dòng mã: "từ-đến|mã": dòng có mặt từ bước nào tới bước nào (bỏ trống "đến" là tới hết).
// Kiểm tra một bước: [dữ liệu vào, ...chữ phải có trong kết quả]; can: mẫu phải có trong mã; pre: mã Python cài trước khi chấm (cố định số ngẫu nhiên, bỏ thời gian chờ).
export const PY = [
  { id: 'py-may-tinh-bo-tui', app: 'python', lv: 1, t: 'Máy tính bỏ túi', mo: 'Cộng, trừ, nhân, chia hai số em nhập vào.', kn: ['input', 'print', 'if'], vao: '12\n5\n*',
    chuyen: 'Cô bán hàng ở căng tin cần tính tiền nhanh. Em làm cho cô một chiếc máy tính: nhập hai số, chọn phép tính, máy cho kết quả.',
    b: [
      { t: 'Hỏi hai số', g: 'Hỏi người dùng hai số rồi đổi sang kiểu số bằng `float()`. In tổng của chúng.', h: ['`input()` trả về chữ. Muốn tính toán phải đổi sang số.', 'Dòng đầu: `a = float(input("Số thứ nhất: "))`. Làm tương tự cho `b`.'], c: [['3\n4\n+', '7'], ['10\n2.5\n+', '12.5']] },
      { t: 'Hỏi phép tính', g: 'Hỏi thêm phép tính là `+` hay `-`. Nếu là `+` thì in tổng, nếu là `-` thì in hiệu.', h: ['Phép tính là chữ nên không cần đổi sang số.', '`if phep == "+":` rồi thụt vào một dòng `print(a + b)`. Sau đó `elif phep == "-":`.'], c: [['9\n4\n-', '5'], ['9\n4\n+', '13']], can: /\bif\b/ },
      { t: 'Thêm nhân và chia', g: 'Thêm phép `*` và `/`. Nếu chia cho 0 thì in `Không chia được cho 0`.', h: ['Kiểm tra số chia trước khi chia.', 'Trong nhánh `/`, viết thêm một `if b == 0:` ở bên trong.'], c: [['6\n7\n*', '42'], ['9\n2\n/', '4.5'], ['9\n0\n/', 'Không chia được cho 0']] },
      { t: 'Báo khi gõ sai', g: 'Nếu người dùng gõ phép tính lạ, in `Em chưa biết phép tính này`.', h: ['Trường hợp còn lại dùng `else`.'], c: [['1\n2\n?', 'chưa biết'], ['1\n2\n+', '3']] },
    ], ma: `1|a = float(input("Số thứ nhất: "))
1|b = float(input("Số thứ hai: "))
1-1|print("Tổng:", a + b)
2|phep = input("Phép tính (+ - * /): ")
2|if phep == "+":
2|    print("Kết quả:", a + b)
2|elif phep == "-":
2|    print("Kết quả:", a - b)
3|elif phep == "*":
3|    print("Kết quả:", a * b)
3|elif phep == "/":
3|    if b == 0:
3|        print("Không chia được cho 0")
3|    else:
3|        print("Kết quả:", a / b)
4|else:
4|    print("Em chưa biết phép tính này")` },
  { id: 'py-diem-trung-binh', app: 'python', lv: 1, t: 'Tính điểm trung bình', mo: 'Nhập điểm các môn, tính trung bình và xếp loại.', kn: ['float', 'round', 'if elif'], vao: '8\n7.5\n9',
    chuyen: 'Cuối tháng, em muốn biết mình học thế nào. Hãy viết chương trình nhận điểm Toán, Văn, Anh rồi cho biết trung bình và xếp loại.',
    b: [
      { t: 'Nhận ba điểm', g: 'Hỏi điểm Toán, Văn, Anh rồi in tổng ba điểm.', h: ['Điểm có thể lẻ như 7.5 nên dùng `float`.'], c: [['8\n7\n9', '24'], ['7.5\n8\n6', '21.5']] },
      { t: 'Tính trung bình', g: 'Tính trung bình cộng, làm tròn một chữ số thập phân bằng `round(so, 1)` rồi in ra.', h: ['Cộng cả ba trong ngoặc rồi mới chia 3.', '`tb = round((toan + van + anh) / 3, 1)`'], c: [['8\n7\n9', '8.0'], ['7\n8\n8', '7.7']] },
      { t: 'Xếp loại', g: 'Từ 8 là `Giỏi`, từ 6.5 là `Khá`, từ 5 là `Trung bình`, còn lại là `Cần cố gắng`.', h: ['Kiểm tra từ mức cao xuống mức thấp.', '`if tb >= 8:` … `elif tb >= 6.5:` … `elif tb >= 5:` … `else:`'], c: [['8\n8\n8', 'Giỏi'], ['7\n7\n6', 'Khá'], ['5\n5\n5', 'Trung bình'], ['3\n4\n2', 'Cần cố gắng']] },
      { t: 'Khen môn cao nhất', g: 'In thêm dòng `Môn cao nhất: ` và tên môn có điểm cao nhất (Toán, Văn hoặc Anh).', h: ['Hàm `max()` cho số lớn nhất.', 'So từng môn với `cao = max(toan, van, anh)`.'], c: [['6\n9\n7', 'Môn cao nhất: Văn'], ['10\n9\n7', 'Môn cao nhất: Toán'], ['1\n2\n7', 'Môn cao nhất: Anh']] },
    ], ma: `1|toan = float(input("Điểm Toán: "))
1|van = float(input("Điểm Văn: "))
1|anh = float(input("Điểm Anh: "))
1-1|print("Tổng:", toan + van + anh)
2|tb = round((toan + van + anh) / 3, 1)
2|print("Trung bình:", tb)
3|if tb >= 8:
3|    print("Xếp loại: Giỏi")
3|elif tb >= 6.5:
3|    print("Xếp loại: Khá")
3|elif tb >= 5:
3|    print("Xếp loại: Trung bình")
3|else:
3|    print("Xếp loại: Cần cố gắng")
4|cao = max(toan, van, anh)
4|if toan == cao:
4|    print("Môn cao nhất: Toán")
4|elif van == cao:
4|    print("Môn cao nhất: Văn")
4|else:
4|    print("Môn cao nhất: Anh")` },
  { id: 'py-may-ban-nuoc', app: 'python', lv: 1, t: 'Máy bán nước tự động', mo: 'Chọn nước, bỏ tiền, nhận tiền thừa.', kn: ['list', 'if', 'phép trừ'], vao: '2\n20000',
    chuyen: 'Trường sắp đặt một máy bán nước. Em viết phần mềm cho máy: hiện danh sách nước, nhận tiền và trả tiền thừa đúng.',
    b: [
      { t: 'Hiện danh sách nước', g: 'Tạo hai danh sách `ten` và `gia` cho: Nước suối 5000, Trà chanh 10000, Sữa đậu 8000. In từng món kèm số thứ tự và giá.', h: ['Danh sách viết trong ngoặc vuông: `ten = ["Nước suối", …]`.', 'Lặp `for i in range(3):` rồi in `i + 1, ten[i], gia[i]`.'], c: [['1\n5000', 'Nước suối', '5000', 'Trà chanh', '10000', 'Sữa đậu', '8000']], can: /\bfor\b|\bwhile\b/ },
      { t: 'Chọn món', g: 'Hỏi số thứ tự món rồi in `Em chọn: ` và tên món.', h: ['Người dùng gõ 1 nhưng vị trí đầu tiên trong danh sách là 0.', '`so = int(input("Chọn món: ")) - 1`'], c: [['2\n10000', 'Em chọn: Trà chanh'], ['3\n10000', 'Em chọn: Sữa đậu']] },
      { t: 'Nhận tiền và trả lại', g: 'Hỏi số tiền bỏ vào. Đủ tiền thì in `Tiền thừa: ` và số tiền trả lại.', h: ['Tiền thừa bằng tiền bỏ vào trừ giá món.'], c: [['1\n20000', 'Tiền thừa: 15000'], ['3\n8000', 'Tiền thừa: 0']] },
      { t: 'Khi thiếu tiền', g: 'Nếu chưa đủ, in `Còn thiếu: ` và số tiền thiếu, không in tiền thừa.', h: ['So tiền với giá trước: `if tien >= gia[so]:`.'], c: [['2\n4000', 'Còn thiếu: 6000'], ['2\n12000', 'Tiền thừa: 2000']], khong: [['2\n4000', 'Tiền thừa']] },
    ], ma: `1|ten = ["Nước suối", "Trà chanh", "Sữa đậu"]
1|gia = [5000, 10000, 8000]
1|for i in range(3):
1|    print(i + 1, ten[i], gia[i])
2|so = int(input("Chọn món: ")) - 1
2|print("Em chọn:", ten[so])
3|tien = int(input("Tiền bỏ vào: "))
3-3|print("Tiền thừa:", tien - gia[so])
4|if tien >= gia[so]:
4|    print("Tiền thừa:", tien - gia[so])
4|else:
4|    print("Còn thiếu:", gia[so] - tien)` },
  { id: 'py-doan-so', app: 'python', lv: 1, t: 'Trò chơi đoán số', mo: 'Máy nghĩ một số, em đoán, máy mách lớn hay nhỏ.', kn: ['random', 'while', 'biến đếm'], vao: '50\n25\n37\n43\n46\n48\n49', pre: 'import random\nrandom.randint = lambda a, b: 37\nrandom.randrange = lambda *a: 37\nrandom.choice = lambda s: 37',
    chuyen: 'Máy tính nghĩ thầm một số từ 1 đến 100. Em đoán, máy nói "lớn quá" hay "nhỏ quá". Bao nhiêu lần thì em đoán trúng?',
    b: [
      { t: 'Máy nghĩ một số', g: 'Dùng `random.randint(1, 100)` để máy chọn số bí mật. Hỏi một lần đoán, trúng thì in `Đúng rồi`.', h: ['Nhớ `import random` ở dòng đầu.', '`bi_mat = random.randint(1, 100)` rồi so sánh với số em đoán.'], c: [['37', 'Đúng rồi']], can: /random/ },
      { t: 'Mách lớn hay nhỏ', g: 'Đoán lớn hơn thì in `Lớn quá`, nhỏ hơn thì in `Nhỏ quá`.', h: ['Có ba trường hợp: bằng, lớn hơn, nhỏ hơn.'], c: [['80', 'Lớn quá'], ['5', 'Nhỏ quá'], ['37', 'Đúng rồi']] },
      { t: 'Đoán tới khi trúng', g: 'Cho đoán nhiều lần, chỉ dừng khi đoán đúng.', h: ['Dùng `while True:` và `break` khi trúng.', 'Đưa phần hỏi và so sánh vào trong vòng lặp, nhớ thụt vào.'], c: [['50\n20\n37', 'Lớn quá', 'Nhỏ quá', 'Đúng rồi']], can: /\bwhile\b/ },
      { t: 'Đếm số lần đoán', g: 'Khi trúng, in thêm `Số lần đoán: ` và số lần.', h: ['Tạo `lan = 0` trước vòng lặp, mỗi lần đoán cộng thêm 1.'], c: [['50\n20\n37', 'Số lần đoán: 3'], ['37', 'Số lần đoán: 1']] },
    ], ma: `1|import random
1|bi_mat = random.randint(1, 100)
4|lan = 0
3|while True:
1-2|doan = int(input("Em đoán số mấy? "))
3|    doan = int(input("Em đoán số mấy? "))
4|    lan = lan + 1
1-2|if doan == bi_mat:
1-2|    print("Đúng rồi!")
3|    if doan == bi_mat:
3|        print("Đúng rồi!")
3|        break
2-2|elif doan > bi_mat:
2-2|    print("Lớn quá")
2-2|else:
2-2|    print("Nhỏ quá")
3|    elif doan > bi_mat:
3|        print("Lớn quá")
3|    else:
3|        print("Nhỏ quá")
4|print("Số lần đoán:", lan)` },
  { id: 'py-oan-tu-ti', app: 'python', lv: 2, t: 'Oẳn tù tì', mo: 'Chơi kéo, búa, bao với máy.', kn: ['random', 'if and or', 'vòng lặp'], vao: 'kéo\nbúa\nbao', pre: 'import random\nrandom.choice = lambda s: "búa"\nrandom.randint = lambda a, b: a + 1\nrandom.randrange = lambda *a: 1',
    chuyen: 'Giờ ra chơi thiếu bạn? Em tự viết một người chơi oẳn tù tì bằng Python.',
    b: [
      { t: 'Máy ra tay', g: 'Tạo danh sách `["kéo", "búa", "bao"]`. Máy chọn ngẫu nhiên bằng `random.choice`, in `Máy ra: ` và lựa chọn.', h: ['`may = random.choice(tay)`'], c: [['kéo\nkéo\nkéo', 'Máy ra: búa']], can: /random/ },
      { t: 'Em ra tay và xét hoà', g: 'Hỏi em ra gì. Hai bên giống nhau thì in `Hoà`.', h: ['Hỏi em trước khi in tay của máy thì mới công bằng.'], c: [['búa\nbúa\nbúa', 'Hoà']] },
      { t: 'Ai thắng?', g: 'Kéo thắng bao, bao thắng búa, búa thắng kéo. In `Em thắng` hoặc `Máy thắng`.', h: ['Có ba cách em thắng. Nối chúng bằng `or`.', '`elif (em == "kéo" and may == "bao") or …`'], c: [['bao\nbao\nbao', 'Em thắng'], ['kéo\nkéo\nkéo', 'Máy thắng'], ['búa\nbúa\nbúa', 'Hoà']] },
      { t: 'Đấu ba ván', g: 'Chơi ba ván, cộng điểm cho bên thắng rồi in tỉ số dạng `Tỉ số: 1 - 2` (em trước, máy sau).', h: ['Tạo `diem_em = 0` và `diem_may = 0` trước vòng lặp.', 'Đưa cả ván chơi vào `for van in range(3):`.'], c: [['bao\nkéo\nbao', 'Tỉ số: 2 - 1'], ['búa\nbúa\nkéo', 'Tỉ số: 0 - 1']], can: /\bfor\b|\bwhile\b/ },
    ], ma: `1|import random
1|tay = ["kéo", "búa", "bao"]
4|diem_em = 0
4|diem_may = 0
4|for van in range(3):
2-3|em = input("Em ra (kéo, búa, bao): ")
1-3|may = random.choice(tay)
1-3|print("Máy ra:", may)
2-3|if em == may:
2-3|    print("Hoà")
3-3|elif (em == "kéo" and may == "bao") or (em == "bao" and may == "búa") or (em == "búa" and may == "kéo"):
3-3|    print("Em thắng")
3-3|else:
3-3|    print("Máy thắng")
4|    em = input("Em ra (kéo, búa, bao): ")
4|    may = random.choice(tay)
4|    print("Máy ra:", may)
4|    if em == may:
4|        print("Hoà")
4|    elif (em == "kéo" and may == "bao") or (em == "bao" and may == "búa") or (em == "búa" and may == "kéo"):
4|        print("Em thắng")
4|        diem_em = diem_em + 1
4|    else:
4|        print("Máy thắng")
4|        diem_may = diem_may + 1
4|print("Tỉ số:", diem_em, "-", diem_may)` },
  { id: 'py-tien-tieu-vat', app: 'python', lv: 2, t: 'Quản lý tiền tiêu vặt', mo: 'Ghi thu, chi và biết mình còn bao nhiêu tiền.', kn: ['list', 'while', 'hàm'], vao: 'thu 100000\nchi 25000\nchi 90000\nxem\nthoat',
    chuyen: 'Tiền mừng tuổi cứ vơi dần mà em không nhớ đã tiêu gì. Hãy làm một cuốn sổ thu chi biết tự cộng trừ.',
    b: [
      { t: 'Đọc lệnh tới khi thoát', g: 'Lặp lại việc hỏi lệnh. Gõ `thoat` thì in `Tạm biệt` và dừng.', h: ['`while True:` kèm `break`.'], c: [['xem\nthoat', 'Tạm biệt'], ['thoat', 'Tạm biệt']], can: /\bwhile\b/ },
      { t: 'Ghi tiền thu', g: 'Lệnh `thu 100000` cộng tiền vào `so_du` rồi in `Số dư: ` và số tiền.', h: ['Tách lệnh thành hai phần: `phan = lenh.split()`.', '`phan[0]` là "thu", `phan[1]` là số tiền dạng chữ. Đổi bằng `int()`.'], c: [['thu 50000\nthu 20000\nthoat', 'Số dư: 50000', 'Số dư: 70000']] },
      { t: 'Ghi tiền chi', g: 'Lệnh `chi 25000` trừ tiền. Không đủ tiền thì in `Không đủ tiền` và giữ nguyên số dư.', h: ['Kiểm tra trước khi trừ.'], c: [['thu 50000\nchi 20000\nthoat', 'Số dư: 30000'], ['thu 5000\nchi 9000\nthu 1000\nthoat', 'Không đủ tiền', 'Số dư: 6000']] },
      { t: 'Xem lại sổ', g: 'Lưu mỗi khoản vào danh sách `so`. Lệnh `xem` in lại từng khoản dạng `thu 50000`.', h: ['Mỗi khi thu hoặc chi thành công: `so.append(lenh)`.', 'Lệnh xem: `for dong in so:` rồi in.'], c: [['thu 50000\nchi 20000\nxem\nthoat', 'thu 50000', 'chi 20000']], can: /append|\+=\s*\[/ },
    ], ma: `2|so_du = 0
4|so = []
1|while True:
1|    lenh = input("Lệnh (thu, chi, xem, thoat): ")
2|    phan = lenh.split()
1|    if lenh == "thoat":
1|        print("Tạm biệt")
1|        break
2|    elif phan[0] == "thu":
2|        so_du = so_du + int(phan[1])
4|        so.append(lenh)
2|        print("Số dư:", so_du)
3|    elif phan[0] == "chi":
3|        if int(phan[1]) > so_du:
3|            print("Không đủ tiền")
3|        else:
3|            so_du = so_du - int(phan[1])
4|            so.append(lenh)
3|            print("Số dư:", so_du)
4|    elif lenh == "xem":
4|        for dong in so:
4|            print(dong)` },
  { id: 'py-thu-vien', app: 'python', lv: 2, t: 'Quản lý thư viện lớp', mo: 'Dùng từ điển để biết còn bao nhiêu cuốn sách.', kn: ['dict', 'for', 'if in'], vao: 'muon Dế Mèn\nmuon Đất rừng\ntra Dế Mèn\nxem\nthoat',
    chuyen: 'Tủ sách của lớp hay bị mất dấu: cuốn nào còn, cuốn nào đã có bạn mượn? Từ điển trong Python sẽ nhớ giúp em.',
    b: [
      { t: 'Lập danh mục sách', g: 'Tạo từ điển `sach` gồm "Dế Mèn": 3, "Đất rừng": 1, "Kính vạn hoa": 2. In từng tên sách kèm số cuốn dạng `Dế Mèn: 3`.', h: ['Từ điển viết trong ngoặc nhọn: `{"Dế Mèn": 3, …}`.', '`for ten in sach:` rồi in `ten` và `sach[ten]`.'], c: [['thoat', 'Dế Mèn: 3', 'Đất rừng: 1', 'Kính vạn hoa: 2']], can: /\{/ },
      { t: 'Mượn sách', g: 'Hỏi lệnh tới khi gõ `thoat`. Lệnh `muon Dế Mèn` làm số cuốn giảm 1 rồi in `Còn lại: ` và số cuốn.', h: ['Tên sách có dấu cách nên cắt chữ: `ten = lenh[5:]`.', '`sach[ten] = sach[ten] - 1`'], c: [['muon Dế Mèn\nmuon Dế Mèn\nthoat', 'Còn lại: 2', 'Còn lại: 1']] },
      { t: 'Hết sách hoặc sai tên', g: 'Hết sách thì in `Hết sách`. Tên không có thì in `Không có sách này`.', h: ['`if ten not in sach:` kiểm tra tên trước.'], c: [['muon Đất rừng\nmuon Đất rừng\nthoat', 'Còn lại: 0', 'Hết sách'], ['muon Sách lạ\nthoat', 'Không có sách này']] },
      { t: 'Trả sách và xem lại', g: 'Lệnh `tra …` làm số cuốn tăng 1. Lệnh `xem` in lại cả danh mục.', h: ['`lenh[4:]` lấy phần sau chữ "tra ".'], c: [['muon Dế Mèn\ntra Dế Mèn\ntra Dế Mèn\nxem\nthoat', 'Còn lại: 2', 'Còn lại: 3', 'Dế Mèn: 4']] },
    ], ma: `1|sach = {"Dế Mèn": 3, "Đất rừng": 1, "Kính vạn hoa": 2}
1|for ten in sach:
1|    print(ten + ":", sach[ten])
2|while True:
2|    lenh = input("Lệnh: ")
2|    if lenh == "thoat":
2|        break
2|    elif lenh.startswith("muon "):
2|        ten = lenh[5:]
2-2|        sach[ten] = sach[ten] - 1
2-2|        print("Còn lại:", sach[ten])
3|        if ten not in sach:
3|            print("Không có sách này")
3|        elif sach[ten] == 0:
3|            print("Hết sách")
3|        else:
3|            sach[ten] = sach[ten] - 1
3|            print("Còn lại:", sach[ten])
4|    elif lenh.startswith("tra "):
4|        ten = lenh[4:]
4|        if ten in sach:
4|            sach[ten] = sach[ten] + 1
4|            print("Còn lại:", sach[ten])
4|    elif lenh == "xem":
4|        for ten in sach:
4|            print(ten + ":", sach[ten])` },
  { id: 'py-dem-nguoc', app: 'python', lv: 2, t: 'Đồng hồ đếm ngược', mo: 'Đếm lùi từng giây, hiện phút và giây.', kn: ['time', '// và %', 'f-string'], vao: '5', pre: 'import time\ntime.sleep = lambda s: None',
    chuyen: 'Lớp em nấu mì trong tiết trải nghiệm và cần một đồng hồ đếm ngược. Đồng hồ phải hiện phút và giây như đồng hồ thật.',
    b: [
      { t: 'Đếm lùi', g: 'Hỏi số giây rồi in lùi từng số tới 1, cuối cùng in `Hết giờ`.', h: ['`range(n, 0, -1)` đếm lùi từ n tới 1.'], c: [['3', '3', '2', '1', 'Hết giờ']], can: /\bfor\b|\bwhile\b/ },
      { t: 'Chờ đúng một giây', g: 'Dùng `time.sleep(1)` để mỗi lần in cách nhau một giây.', h: ['Nhớ `import time` ở đầu. Đặt lệnh chờ bên trong vòng lặp.'], c: [['2', '2', '1', 'Hết giờ']], can: /import\s+time[\s\S]*sleep\s*\(|from\s+time\s+import[\s\S]*sleep\s*\(/ },
      { t: 'Đổi ra phút và giây', g: 'Hiện dạng `01:05` thay cho `65`.', h: ['Phút là `giay // 60`, giây lẻ là `giay % 60`.', 'Thêm số 0 ở trước: `f"{phut:02d}:{le:02d}"`.'], c: [['65', '01:05', '01:00', '00:59', '00:01', 'Hết giờ']] },
      { t: 'Nhắc khi sắp hết', g: 'Khi còn đúng 3 giây, in thêm `Sắp xong rồi!`.', h: ['So sánh số giây trong vòng lặp với 3.'], c: [['5', '00:03', 'Sắp xong rồi!', '00:02']], khong: [['2', 'Sắp xong']] },
    ], ma: `2|import time
1|n = int(input("Đếm mấy giây? "))
1|for giay in range(n, 0, -1):
1-2|    print(giay)
3|    phut = giay // 60
3|    le = giay % 60
3|    print(f"{phut:02d}:{le:02d}")
4|    if giay == 3:
4|        print("Sắp xong rồi!")
2|    time.sleep(1)
1|print("Hết giờ!")` },
  { id: 'py-ran-san-moi', app: 'python', lv: 3, t: 'Rắn săn mồi theo lượt', mo: 'Vẽ sân bằng chữ, đi từng bước, ăn mồi dài ra.', kn: ['list lồng nhau', 'hàm', 'toạ độ'], vao: 'd\nd\ns\ns\nd\na',
    chuyen: 'Trò rắn săn mồi có trên những chiếc điện thoại đầu tiên. Bản của em chạy theo lượt: gõ w, a, s, d để đi một bước.',
    b: [
      { t: 'Vẽ sân chơi', g: 'Viết hàm `ve()` in sân 5 hàng, 8 cột: `.` là ô trống, `O` là đầu rắn ở hàng 1 cột 1, `*` là mồi ở hàng 1 cột 3. Hàng và cột đếm từ 0.', h: ['Hai vòng lặp lồng nhau: hàng ở ngoài, cột ở trong.', 'Ghép một hàng thành chuỗi rồi mới in. `ran = [(1, 1)]`, `moi = (1, 3)`.'], c: [['q', '........', '.O.*....']], can: /\bdef\b/ },
      { t: 'Đi theo phím', g: 'Hỏi phím tới khi gõ `q`. `d` sang phải, `a` sang trái, `w` lên, `s` xuống. Mỗi bước vẽ lại sân.', h: ['Từ điển hướng: `{"w": (-1, 0), "s": (1, 0), "a": (0, -1), "d": (0, 1)}`.', 'Đầu mới = đầu cũ cộng hướng. Rắn mới là `[dau] + ran[:-1]`.'], c: [['d\nq', '..O*....'], ['s\nq', '...*....', '.O......']] },
      { t: 'Ăn mồi dài ra', g: 'Khi đầu chạm mồi, rắn dài thêm một ô (thân là `o`), in `Điểm: ` và điểm, mồi mới xuất hiện ở hàng 3 cột 5.', h: ['Ăn mồi thì không bỏ khúc đuôi: `ran = [dau] + ran`.'], c: [['d\nd\nq', 'Điểm: 1', '..oO....', '.....*..']] },
      { t: 'Thua khi đụng tường hay đụng mình', g: 'Ra ngoài sân hoặc cắn vào thân thì in `Thua rồi` và dừng.', h: ['Kiểm tra đầu mới trước khi di chuyển.', '`if not (0 <= hang < 5 and 0 <= cot < 8) or dau in ran:`'], c: [['a\na\nq', 'Thua rồi'], ['w\nw', 'Thua rồi'], ['d\nd\na', 'Thua rồi']] },
    ], ma: `1|ran = [(1, 1)]
1|moi = (1, 3)
3|diem = 0
1|
1|def ve():
1|    for hang in range(5):
1|        dong = ""
1|        for cot in range(8):
1|            if (hang, cot) == ran[0]:
1|                dong = dong + "O"
3|            elif (hang, cot) in ran:
3|                dong = dong + "o"
1|            elif (hang, cot) == moi:
1|                dong = dong + "*"
1|            else:
1|                dong = dong + "."
1|        print(dong)
1|
1|ve()
2|huong = {"w": (-1, 0), "s": (1, 0), "a": (0, -1), "d": (0, 1)}
2|while True:
2|    phim = input("w a s d, q để thoát: ")
2|    if phim == "q":
2|        break
2|    if phim not in huong:
2|        continue
2|    dau = (ran[0][0] + huong[phim][0], ran[0][1] + huong[phim][1])
4|    if not (0 <= dau[0] < 5 and 0 <= dau[1] < 8) or dau in ran:
4|        print("Thua rồi")
4|        break
2-2|    ran = [dau] + ran[:-1]
3|    if dau == moi:
3|        ran = [dau] + ran
3|        diem = diem + 1
3|        moi = (3, 5)
3|        print("Điểm:", diem)
3|    else:
3|        ran = [dau] + ran[:-1]
2|    ve()` },
  { id: 'py-quan-ly-hoc-sinh', app: 'python', lv: 3, t: 'Quản lý học sinh', mo: 'Lưu danh sách ra tệp, đọc lại, sắp xếp theo điểm.', kn: ['tệp', 'dict', 'sort'], vao: 'An 8\nBình 9.5\nChi 7\n',
    chuyen: 'Lớp trưởng cần danh sách điểm sắp từ cao xuống thấp, và danh sách phải được cất vào tệp để không phải nhập lại.',
    b: [
      { t: 'Nhập danh sách', g: 'Mỗi dòng gồm tên và điểm, ví dụ `An 8`. Dòng trống thì dừng. In `Đã nhập: ` và số học sinh.', h: ['`dong.split()` tách tên và điểm.', 'Mỗi em là một từ điển: `{"ten": ten, "diem": float(diem)}`.'], c: [['An 8\nBình 9.5\n\n', 'Đã nhập: 2'], ['An 8\n\n', 'Đã nhập: 1']] },
      { t: 'Ghi ra tệp', g: 'Ghi danh sách vào tệp `lop.txt`, mỗi em một dòng dạng `An,8.0`. In `Đã lưu lop.txt`.', h: ['`with open("lop.txt", "w", encoding="utf-8") as f:`', 'Nhớ thêm `\\n` ở cuối mỗi dòng.'], c: [['An 8\nBình 9.5\n\n', 'Đã lưu lop.txt']], can: /open\s*\(/, tep: ['lop.txt', 'Bình,9.5'] },
      { t: 'Đọc lại từ tệp', g: 'Mở lại tệp, đọc từng dòng vào danh sách mới `lop` rồi in tên từng em.', h: ['`for dong in f:` rồi `dong.strip().split(",")`.'], c: [['An 8\nBình 9.5\n\n', 'An', 'Bình']], can: /open[\s\S]*open/ },
      { t: 'Sắp xếp theo điểm', g: 'Sắp `lop` từ điểm cao xuống thấp rồi in dạng `1. Bình 9.5`.', h: ['`lop.sort(key=lambda hs: hs["diem"], reverse=True)`', 'Có thể tự viết sắp xếp nổi bọt nếu em thích thử sức.'], c: [['An 8\nBình 9.5\nChi 7\n\n', '1. Bình 9.5', '2. An 8.0', '3. Chi 7.0']] },
    ], ma: `1|ds = []
1|while True:
1|    dong = input("Tên và điểm: ")
1|    if dong == "":
1|        break
1|    ten, diem = dong.split()
1|    ds.append({"ten": ten, "diem": float(diem)})
1|print("Đã nhập:", len(ds))
2|with open("lop.txt", "w", encoding="utf-8") as f:
2|    for hs in ds:
2|        f.write(hs["ten"] + "," + str(hs["diem"]) + "\\n")
2|print("Đã lưu lop.txt")
3|lop = []
3|with open("lop.txt", encoding="utf-8") as f:
3|    for dong in f:
3|        ten, diem = dong.strip().split(",")
3|        lop.append({"ten": ten, "diem": float(diem)})
3-3|for hs in lop:
3-3|    print(hs["ten"])
4|lop.sort(key=lambda hs: hs["diem"], reverse=True)
4|for i in range(len(lop)):
4|    print(f"{i + 1}. {lop[i]['ten']} {lop[i]['diem']}")` },
  { id: 'py-chatbot', app: 'python', lv: 3, t: 'Chatbot kịch bản', mo: 'Trả lời theo từ khoá, nhớ tên người nói chuyện.', kn: ['dict', 'chuỗi', 'hàm'], vao: 'Minh\nchào bạn\nhôm nay thời tiết sao\nbạn thích gì\ntạm biệt',
    chuyen: 'Chatbot kịch bản không "hiểu" như người. Nó tìm từ khoá rồi chọn câu trả lời em đã viết sẵn. Làm xong, em sẽ biết vì sao nó có lúc trả lời ngớ ngẩn.',
    b: [
      { t: 'Làm quen', g: 'Hỏi tên rồi in `Chào Minh!` (thay bằng tên vừa nhập).', h: ['Dùng f-string: `f"Chào {ten}!"`.'], c: [['Minh\ntạm biệt', 'Chào Minh!'], ['Lan\ntạm biệt', 'Chào Lan!']] },
      { t: 'Nói chuyện tới khi tạm biệt', g: 'Lặp lại việc nghe câu nói. Câu có chữ `tạm biệt` thì in `Hẹn gặp lại` và dừng. Câu khác thì in `Mình chưa hiểu`.', h: ['`if "tạm biệt" in cau:` tìm chữ trong câu.'], c: [['Minh\nabc\ntạm biệt', 'Mình chưa hiểu', 'Hẹn gặp lại']], can: /\bwhile\b/ },
      { t: 'Trả lời theo từ khoá', g: 'Tạo từ điển `tra_loi` với ít nhất ba từ khoá, trong đó có `thời tiết` (câu trả lời có chữ `trời`) và `thích` (câu trả lời có chữ `lập trình`). Gặp từ khoá thì in câu trả lời.', h: ['`for khoa in tra_loi:` rồi kiểm tra `khoa in cau`.', 'Viết hàm `tim(cau)`: tìm thấy thì `return tra_loi[khoa]`, hết vòng lặp thì `return "Mình chưa hiểu"`.'], c: [['A\nthời tiết hôm nay\ntạm biệt', 'trời'], ['A\nbạn thích gì\ntạm biệt', 'lập trình'], ['A\nxyz\ntạm biệt', 'Mình chưa hiểu']], can: /\{[\s\S]*:[\s\S]*,[\s\S]*:[\s\S]*,[\s\S]*:/ },
      { t: 'Không phân biệt chữ hoa', g: '`THỜI TIẾT` cũng phải hiểu như `thời tiết`.', h: ['`cau.lower()` đổi cả câu thành chữ thường.'], c: [['A\nTHỜI TIẾT sao rồi\nTạm Biệt', 'trời', 'Hẹn gặp lại']] },
    ], ma: `1|ten = input("Bạn tên gì? ")
1|print(f"Chào {ten}!")
3|tra_loi = {
3|    "thời tiết": "Mình không thấy trời, nhưng mong là nắng đẹp.",
3|    "thích": "Mình thích lập trình và đọc truyện.",
3|    "chào": "Chào bạn, hôm nay bạn học gì?",
3|}
3|
3|def tim(cau):
3|    for khoa in tra_loi:
3|        if khoa in cau:
3|            return tra_loi[khoa]
3|    return "Mình chưa hiểu"
3|
2|while True:
2-3|    cau = input("Bạn: ")
4|    cau = input("Bạn: ").lower()
2|    if "tạm biệt" in cau:
2|        print("Hẹn gặp lại")
2|        break
2-2|    print("Mình chưa hiểu")
3|    print(tim(cau))` },
  { id: 'py-phieu-luu', app: 'python', lv: 4, t: 'Game phiêu lưu nhỏ', mo: 'Dùng lớp và đối tượng để tạo nhân vật, quái vật.', kn: ['class', 'self', 'phương thức'], vao: 'danh\ndanh\nuong\ndanh\ndanh',
    chuyen: 'Trong rừng Tin học có con Rồng Lỗi canh kho báu. Mỗi nhân vật có tên, máu và cách đánh riêng. Đó chính là đối tượng.',
    b: [
      { t: 'Tạo lớp Nhân vật', g: 'Viết `class NhanVat` có `ten`, `mau`, `suc` và hàm `hien()` in dạng `Dũng: 30 máu`. Tạo `em = NhanVat("Dũng", 30, 8)` rồi gọi `em.hien()`.', h: ['Hàm khởi tạo: `def __init__(self, ten, mau, suc):`', 'Trong hàm khởi tạo: `self.ten = ten`.'], c: [['', 'Dũng: 30 máu']], can: /class\s+\w+/ },
      { t: 'Biết đánh', g: 'Thêm hàm `danh(self, ke)`: trừ `suc` vào máu của `ke`, in `Dũng đánh Rồng, mất 8 máu`. Tạo `rong = NhanVat("Rồng", 25, 6)` và cho em đánh một lần.', h: ['`ke` cũng là một nhân vật nên có `ke.mau`.', '`ke.mau = ke.mau - self.suc`'], c: [['danh', 'Dũng đánh Rồng, mất 8 máu']] },
      { t: 'Trận đấu theo lượt', g: 'Hỏi lệnh `danh`. Sau lượt của em, rồng đánh trả. Ai hết máu trước thì thua: in `Em thắng` hoặc `Em thua`.', h: ['`while em.mau > 0 and rong.mau > 0:`', 'Rồng chỉ đánh trả khi còn máu.'], c: [['danh\ndanh\ndanh\ndanh', 'Rồng đánh Dũng, mất 6 máu', 'Em thắng']], can: /\bwhile\b/ },
      { t: 'Hiệp sĩ biết uống thuốc', g: 'Tạo `class HiepSi(NhanVat)` có thêm hàm `uong()` hồi 10 máu, tối đa 30. Lệnh `uong` dùng thuốc, in `Hồi máu: ` và số máu hiện có.', h: ['Lớp con dùng lại mọi thứ của lớp cha.', '`self.mau = min(30, self.mau + 10)`'], c: [['danh\ndanh\nuong\ndanh\ndanh', 'Hồi máu: 28', 'Em thắng']], can: /class\s+\w+\s*\(\s*\w+\s*\)/ },
    ], ma: `1|class NhanVat:
1|    def __init__(self, ten, mau, suc):
1|        self.ten = ten
1|        self.mau = mau
1|        self.suc = suc
1|
1|    def hien(self):
1|        print(f"{self.ten}: {self.mau} máu")
2|
2|    def danh(self, ke):
2|        ke.mau = ke.mau - self.suc
2|        print(f"{self.ten} đánh {ke.ten}, mất {self.suc} máu")
1|
4|class HiepSi(NhanVat):
4|    def uong(self):
4|        self.mau = min(30, self.mau + 10)
4|        print("Hồi máu:", self.mau)
4|
1-3|em = NhanVat("Dũng", 30, 8)
4|em = HiepSi("Dũng", 30, 8)
1|em.hien()
2|rong = NhanVat("Rồng", 25, 6)
2-2|em.danh(rong)
3|while em.mau > 0 and rong.mau > 0:
3|    lenh = input("Lệnh: ")
4|    if lenh == "uong":
4|        em.uong()
4|    else:
4|        em.danh(rong)
3-3|    em.danh(rong)
3|    if rong.mau > 0:
3|        rong.danh(em)
3|if em.mau > 0:
3|    print("Em thắng")
3|else:
3|    print("Em thua")` },
];
