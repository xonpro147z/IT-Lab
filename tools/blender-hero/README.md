# Nhân vật "Bạn học sinh" thế hệ mới

Dựng bằng Blender (gói `bpy`), không cần mở cửa sổ Blender:

    pip install bpy numpy scipy scikit-image pillow
    cd tools/blender-hero && python3 build.py     # khoảng 5 phút

Kết quả: `src/ic3/world/models/hero/hero.glb` (20 bộ phận × 3 mức chi tiết, có xương) và `hero_n.webp` (normal map).

- `sculpt.py` bộ nặn hình (SDF → lưới); `parts.py` đầu, thân, tay, chân, quần áo; `eyes.py` mắt, mi, lông mày.
- `antigravity.py` giày, balô, ba kiểu tóc do Antigravity (Gemini) viết, đã chỉnh nhẹ.
- `build.py` giảm lưới, trải UV, nướng normal map, gắn xương, xuất GLB; `preview.py` ảnh nháp.
- Màu không nằm trong GLB: mỗi đỉnh mang số vùng, `hero.js` tô theo đồ học sinh chọn.
