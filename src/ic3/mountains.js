// Mười ngọn núi của Đỉnh cao tinh thông: [tên, độ cao thật (m), nơi, ba điều thú vị, hạt bay, kẻ quấy rầy trong trò Xua đuổi]. Tranh: art/peaks/<khoá>.webp, đường leo: peak-path.js (tools/blender-peaks/peaks.py)
export const MT = {
  fansipan: ['Fansipan', 3147, 'Lào Cai, Việt Nam', ['Nóc nhà Đông Dương, cao nhất ba nước Việt Nam, Lào, Campuchia.', 'Mùa đông trên đỉnh đôi khi có băng và tuyết.', 'Dưới chân núi là ruộng bậc thang của người Mông và người Dao.'], '', 'muỗi'],
  badden: ['Núi Bà Đen', 986, 'Tây Ninh, Việt Nam', ['Ngọn núi cao nhất Nam Bộ, nổi lên giữa đồng bằng.', 'Đây là một núi lửa đã tắt từ rất lâu.', 'Ngày trời trong, từ đỉnh núi nhìn thấy hồ Dầu Tiếng.'], '', 'đom đóm'],
  fuji: ['Núi Phú Sĩ', 3776, 'Nhật Bản', ['Ngọn núi cao nhất Nhật Bản, vẫn là một núi lửa đang ngủ.', 'Lần phun gần nhất là năm 1707.', 'Mùa leo núi chỉ kéo dài khoảng hai tháng hè.'], 'petal', 'dơi'],
  everest: ['Everest', 8849, 'Nepal và Trung Quốc', ['Ngọn núi cao nhất thế giới so với mực nước biển.', 'Người Nepal gọi núi là Sagarmatha.', 'Trên đỉnh, mỗi hơi thở chỉ còn khoảng một phần ba ôxi.'], 'snow', 'quạ'],
  kilimanjaro: ['Kilimanjaro', 5895, 'Tanzania, châu Phi', ['Ngọn núi cao nhất châu Phi, nằm rất gần xích đạo mà vẫn có băng.', 'Leo từ chân lên đỉnh, em đi qua rừng mưa, đồng cỏ rồi sa mạc đá.', 'Đây là núi đứng riêng một mình cao nhất thế giới.'], '', 'muỗi'],
  matterhorn: ['Matterhorn', 4478, 'Thuỵ Sĩ và Ý', ['Hình chóp bốn mặt nổi tiếng nhất dãy Alps.', 'Bốn mặt núi nhìn gần đúng về bốn hướng.', 'Con người lên tới đỉnh lần đầu năm 1865.'], 'snow', 'quạ'],
  denali: ['Denali', 6190, 'Alaska, Hoa Kỳ', ['Ngọn núi cao nhất Bắc Mỹ.', 'Tên Denali nghĩa là "ngọn núi cao".', 'Mùa đông trên núi có lúc lạnh dưới âm 50 độ.'], 'snow', 'dơi'],
  aconcagua: ['Aconcagua', 6961, 'Argentina', ['Ngọn núi cao nhất ngoài châu Á.', 'Đây là đỉnh cao nhất của dãy Andes dài khoảng 7.000 km.', 'Gió ở đây mạnh tới mức có tên riêng là gió trắng.'], '', 'dơi'],
  ban: ['Núi Bàn', 1085, 'Cape Town, Nam Phi', ['Đỉnh núi phẳng như mặt bàn, rộng khoảng ba cây số.', 'Khi mây phủ đỉnh, người dân gọi đó là khăn trải bàn.', 'Trên núi có hơn một nghìn loài cây.'], '', 'quạ'],
  vesuvius: ['Vesuvius', 1281, 'Napoli, Ý', ['Năm 79, núi lửa này phun trào và vùi lấp thành phố Pompeii.', 'Đây là một trong những núi lửa được theo dõi kĩ nhất thế giới.', 'Lần phun gần nhất là năm 1944.'], 'ash', 'đom đóm'],
};
export const BAO = { snow: ['Lở tuyết', 'Phủi tuyết', '#ffffff'], petal: ['Bão hoa', 'Gạt hoa', '#ffc4da'], ash: ['Mưa tro', 'Phủi tro', '#6a5550'], '': ['Bão lá', 'Gạt lá', '#8fbf45'] }; // cơn bão ở mỗi núi: [tên, việc cần làm, màu hạt]
export const DO = { cut: ['search', 'Kính lúp', 'Bỏ bớt phương án sai ở câu chọn một đáp án'], again: ['undo', 'Thêm một lượt', 'Nếu sai, em được trả lời lại ngay câu đó'], twice: ['star', 'Nhân đôi', 'Câu đúng kế tiếp được gấp đôi điểm'] };
export const TITLE = { score: ['trophy', 'Cao điểm nhất'], fast: ['shoe', 'Leo nhanh nhất'], clear: ['shield', 'Người mở đường'], retry: ['muscle', 'Bền bỉ nhất'] };
