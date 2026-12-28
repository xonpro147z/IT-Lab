# Chuỗi dựng hình của đảo – 2.12.0-beta.1

Mã chính: `src/ic3/world/light2.js`, `post.js`, `world.js`. Áp dụng khi bật *Ánh sáng và màu mới*.

## Sơ đồ

```mermaid
flowchart TD
  G["Giờ, thời tiết (sky.js)"] --> U["updateLight: nắng, trời, đèn, phòng<br/>1 lần mỗi khung, chỉ ghi số"]
  B["bakeLamps: gộp đèn đường vào 1 ảnh<br/>chỉ lúc dựng đảo"] --> M
  U --> M["Vật liệu: nắng + trời + đèn + phòng + bù sáng mặt<br/>tính trong màu tuyến tính"]
  S["Bản đồ bóng nắng"] --> M
  M --> F["Hoà màu xa (fog)"]
  F --> Q{"Máy có hậu kỳ?"}
  Q -- "Có" --> H["Ảnh HDR nửa thực, MSAA 0/2/4"]
  H --> A["Bóng khe kẽ, nửa độ phân giải<br/>1 lượt tính + 2 lượt làm mờ"]
  H --> L["Quầng sáng, nửa độ phân giải"]
  A --> C["1 lượt gộp: xoá phông, nét hoặc khử răng cưa,<br/>bóng khe, hơi ẩm, chỉnh màu + nén sáng, tối góc, sRGB, nhiễu chống sọc"]
  L --> C
  C --> O["Màn hình"]
  Q -- "Không (máy yếu)" --> T["Chỉnh màu + nén sáng ngay trong vật liệu, ra sRGB"]
  T --> O
  Q -- "Máy 2 GB" --> X["Cách vẽ cũ, không đổi gì"]
  X --> O
```

## Quy ước màu
- Ảnh màu đọc vào là sRGB, đổi sang tuyến tính rồi mới tính sáng. Ảnh dữ liệu (vân, độ bóng, che bóng) không đổi.
- Mọi phép cộng sáng diễn ra ở màu tuyến tính, trước khi nén.
- **Mỗi điểm ảnh chỉ nén sáng một lần, đổi sang sRGB một lần:** ở lượt gộp nếu có hậu kỳ, ở vật liệu nếu không.
- Đường nén: Khronos Neutral. Bản dịch cho học sinh chỉ chứa đúng đường này; năm đường để so chỉ có trong Visual Studio.
- Thứ tự chỉnh: phơi sáng → cân bằng trắng → tương phản → nén → độ tươi → vùng sáng, vùng tối → gamma. Máy không hậu kỳ viết thẳng số vào shader và tính tương phản theo độ sáng chung cho nhẹ.

## Theo mức máy
| Máy | Bóng nắng | Bóng khe | Quầng sáng | Khử răng cưa | Chỉnh màu |
|---|---|---|---|---|---|
| Đẹp | 4096 | 16 mẫu | Có | MSAA 4× | Lượt gộp |
| Vừa | 2048 | 8 mẫu | Có | MSAA 2× | Lượt gộp |
| Mức thấp có hậu kỳ | 2048 hoặc 1024 | Không | Không | Khử nhẹ trong lượt gộp | Lượt gộp |
| Máy yếu (Nhẹ) | 1024 hoặc vệt tròn | Không | Không | Của trình duyệt | Trong vật liệu |
| 2 GB hoặc 2 nhân | Cách cũ | – | – | – | Cách cũ |

## Đèn không tốn thêm
Không có `PointLight`, `SpotLight` nào được thêm. Đèn đường là một ảnh 512² (máy yếu 256²) nhìn từ trên xuống; vật liệu đọc ảnh theo vị trí. Phòng là một hộp với dãy đèn trần tính bằng công thức; mỗi lúc chỉ một phòng, là phòng người chơi đang đứng.

## Không ảnh hưởng ngoài đảo
Các mẩu shader dùng chung có cờ “đang vẽ đảo”, chỉ bật trong lúc vẽ cảnh đảo (`onIsland`). Tủ đồ, trò chơi nhỏ, bản đồ 3D vẽ khi cờ tắt nên giữ công thức cũ. Khi công tắc tắt, không mẩu shader nào bị sửa.

## Thêm hoặc sửa
- Đèn đường mới: thêm vào danh sách đưa cho `bakeLamps` trong `world.js`.
- Bộ màu mới: thêm một dòng vào `PRESETS`; đổi `DEFAULT_PRESET` để đặt mặc định.
- Vật liệu riêng (tự viết ánh sáng): khai `#define L2_OWN` rồi tự gọi `lampAt`, `inRoom`, `roomAt`, nếu không sẽ cộng sáng hai lần.
- Xem và tinh chỉnh: mở `visual-studio.html`, mục Ánh sáng và màu; lưu JSON rồi chép số vào `PRESETS`.
