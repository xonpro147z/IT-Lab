# Luật chơi năm trò mới (2.21.1-beta.1)
Cả năm trò: chấm trên máy thầy cô, dùng chung ngân hàng câu hỏi, câu sai quay lại sau ba câu, vào muộn được, rớt mạng nối lại đúng chỗ, tắt máy thầy cô mở lại được. Điểm trò chơi và điểm học tập tách riêng. Không ai bị loại.

## Bảng ô tri thức (`quiz/grid.js`)
- Bàn 3×3 đến 6×6, 2 đến 8 đội. Đội tới lượt bỏ phiếu chọn đảo trong 10 giây, **cả lớp** cùng trả lời.
- Đội tới lượt có từ nửa số bạn đúng thì chiếm. Không đủ thì đội khác đúng nhiều nhất (từ 60%) được chiếm. Hai đội ngang nhau thì ưu tiên đội đang ít đảo hơn.
- Thách đảo của đội bạn: mỗi đội 2 lần, chỉ được khi đội mình đúng còn đội giữ đảo không đúng. Đảo vừa đổi chủ được yên 2 lượt.
- Đảo đặc biệt (một phần tư bàn): khiên, nhân đôi, thử thách, trợ giúp, cơ hội thứ hai, bí ẩn.
- Bảy cách thắng: nhiều đảo, hàng ngang, hàng dọc, đường chéo, hàng bất kỳ, vùng liền lớn nhất, nhiều điểm.
- **Chỉ dùng màn chiếu:** không cần máy học sinh. Thầy cô bấm đáp án của từng đội rồi chốt.

## Kéo co 1vs1 (`quiz/duel.js`)
- Mọi cặp thi cùng lúc, 48 em là 24 cặp. Hai em trong cặp nhận cùng thứ tự câu.
- Mỗi câu đúng kéo 31% quãng đường, chuỗi đúng thêm tối đa 9%. Sai thì chờ 2 giây.
- Giữa hai hiệp có thử thách bấm nhịp, lợi thế tối đa bằng một phần tư câu đúng.
- Ghép: ngẫu nhiên, theo trình độ, thầy cô chỉ định, vòng tròn, loại trực tiếp, luyện với máy. Lớp lẻ thì một em gặp máy tập, mỗi trận đổi người. Thua ở loại trực tiếp vẫn đấu nhánh giao lưu.
- Thắng 3 điểm, hoà 1 điểm. Bạn rớt mạng thì máy tập kéo thay.

## Đường đua đỉnh núi (`quiz/summit.js`)
- 700 m, bảy vùng. Mỗi câu đúng một bước (mặc định 16 câu là tới). Sai tụt một phần tư bước, không bao giờ dưới trạm vừa qua.
- Ba chỗ rẽ: cầu treo đi đều; dây leo lên nhanh hơn 25% nhưng sai tụt ba phần tư bước.
- Đúng ba câu liền được bệ nhảy thêm nửa bước. Có giày tăng tốc, phao cứu hộ, hai cửa thử thách.
- Nhóm cuối bảng được tiếp tế phao. Người đầu tiên lên đỉnh thì cả lớp còn 90 giây.

## Bí mật két sắt (`quiz/safe.js`)
- Câu đúng được một chìa khoá và chọn một phần thưởng: 10 pha lê, một manh mối, hoặc khiên.
- Mỗi chìa là một lần thử mã. Máy báo mấy biểu tượng đúng chỗ, mấy biểu tượng có nhưng sai chỗ. Sổ tay tự ghi.
- Mở được: 30 pha lê từ kho chung, lấy thêm tối đa 10% và không quá 15 của chủ két. Em ở nửa dưới bảng không bị lấy. Két bị mở được đổi mã và bảo vệ 60 giây.
- Két Rùa Vua ai cũng thử được, để không em nào hết két. Mã là biểu tượng trong trò, không liên quan mật khẩu thật.

## Đấu trường năng lượng (`quiz/energy.js`)
- 2 đến 48 em, cá nhân hoặc 2 đến 6 đội. Đi bằng chuột hoặc W A S D. Phím không phụ thuộc bộ gõ tiếng Việt.
- Năng lượng chỉ đến từ câu đúng. Tám kỹ năng: ném cầu, khiên, hồi tim, chạy nhanh, dịch chuyển, sóng đẩy, giúp bạn, bật trạm.
- Đang đọc câu thì không ai chạm được, đổi lại không nhận điểm trạm. Đóng câu mà không trả lời thì 8 giây sau mới mở câu mới, nên không trốn mãi trong bong bóng được.
- Hết ba tim thì về vạch xuất phát 4 giây, giữ nguyên điểm và năng lượng.
- Câu đúng 15 điểm, trúng 5 điểm, hạ gục 15 điểm và chỉ tính một lần mỗi 30 giây cho cùng một bạn.

## Khác với yêu cầu
- Chế độ khán giả của Đấu trường: thầy cô xem toàn cảnh hoặc theo em dẫn đầu trên màn chiếu. Học sinh chưa có chế độ chỉ xem.
- Nhân vật bám dây leo đứng sát vách và nhún lên, chưa có động tác leo riêng.

---
# Bản trước
# Luật chơi (2.20.0-beta.1)

## Rung chuông vàng
Luật và cách chấm giữ nguyên bản 2.19 (`quiz/bell.js`). Chỉ thêm 8,5 giây trước câu đầu để giới thiệu sân.

## Đua xe kiến thức (mới, `quiz/race.js`)
- Cả lớp trả lời cùng một câu lúc xe chạy đều. **Không em nào phải lái xe.** Hết giờ, xe trả lời đúng tăng tốc.
- Đúng: 100 m. Nhanh: thêm tối đa 20 m. Đúng liên tiếp: thêm tối đa 20 m. Sai hoặc bỏ trống: 0 m, không bị lùi.
- Trả lời đúng chậm nhất vẫn được 100 m, còn mọi phần thưởng của một câu cộng lại chỉ 40 m. Kiến thức quyết định, không phải tốc độ bấm.
- Cá nhân hoặc 2 đến 4 đội. Đội tính theo **trung bình**, nên đội đông hay ít đều công bằng.
- Em chọn một trong 8 màu xe ở sảnh. Chơi theo đội thì xe mang màu đội.
- Vào muộn: vào được ngay, xe ở cuối đoàn, có dòng báo.
- Quãng đường của câu đang hỏi chỉ công bố khi hết giờ, nên không đoán được bạn đúng hay sai.
- XP theo số câu đúng (15 XP mỗi câu), Coin theo mức chung của phòng thi.

## Kéo co
- Mỗi câu đúng kéo dây một lượt. Lực mỗi lượt chia theo số em **đang chơi** của đội (thấy trong 20 giây gần nhất), nên 3 em đấu 12 em vẫn cân.
- Sân đủ 24 em mỗi đội (vẽ tối đa 40).
- **Sửa lỗi cũ:** màn chiếu của thầy cô trước đây cho nhân vật đội thua ăn mừng ở cuối trận. Kết quả và điểm khi đó vẫn đúng, chỉ hình sai.

## Các chế độ cũ
Cổ điển, Đấu đội, Hacker, Quán cà phê, Leo núi giữ nguyên luật. Chúng dùng chung hiệu ứng đếm ngược, thắng, hoàn thành và huy chương mới.

## Thêm chế độ mới
Một tệp trong `quiz/` và một dòng trong `quiz/engine.js`; sân 3D dựng bằng `createShow` rồi khai báo trong `show-client.js`.
