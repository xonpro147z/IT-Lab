# Xin ký số miễn phí cho bản Windows (SignPath Foundation)

Mục đích: bộ cài `.exe` có chữ ký số → Windows không còn báo "phần mềm không an toàn / Unknown publisher".
SignPath Foundation ký miễn phí cho phần mềm mã nguồn mở. Nhà phát hành hiện trên chữ ký là **SignPath Foundation**.

## Repo đã chuẩn bị sẵn
- `LICENSE` – giấy phép MIT (giấy phép mã nguồn mở được OSI công nhận, trùng với `"license": "MIT"` trong package.json).
- `CODE_SIGNING_POLICY.md` – chính sách ký số (vai trò, tệp được ký, quyền riêng tư) với câu ghi công SignPath yêu cầu.
- Bộ cài được build tự động bằng GitHub Actions từ tag `v*` (`.github/workflows/build.yml`), đã có nhiều bản phát hành.

## Thầy/cô cần tự làm
1. Bật **xác thực 2 lớp** cho tài khoản GitHub (Settings › Password and authentication).
2. Vào https://signpath.org/apply và điền đơn: tên dự án IT Island, repo `https://github.com/xonpro147z/IT-Lab`,
   giấy phép MIT, liên kết chính sách `https://github.com/xonpro147z/IT-Lab/blob/main/CODE_SIGNING_POLICY.md`.
   Mô tả gợi ý: *Free desktop app for Vietnamese schools: office-software simulator, IC3 digital-literacy practice,
   3D PC assembly, typing, classroom LAN quizzes. Used by teachers and students in computer labs.*
3. Chờ SignPath duyệt (không chắc được nhận, có thể mất vài tuần). Khi được duyệt, SignPath gửi:
   Organization ID, Project slug, Signing policy slug và cách tạo API token.
4. Gửi lại cho Claude các mã đó (không gửi token – token dán vào GitHub › Settings › Secrets › `SIGNPATH_API_TOKEN`).
   Claude sẽ thêm bước ký vào quy trình build. Lưu ý kỹ thuật: ký xong phải tính lại mã băm trong `latest.yml`/`teacher.yml`
   nếu không máy học sinh sẽ từ chối bản cập nhật.

## Trong lúc chờ
- Lần cài đầu: bấm **More info → Run anyway**. Các lần sau phần mềm tự cập nhật, không hiện cảnh báo nữa.
- Phòng máy có quản trị: có thể cài hàng loạt bằng lệnh `IT-Island-x.y.z-Setup.exe /S` (cài im lặng).
