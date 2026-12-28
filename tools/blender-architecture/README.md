# Kiến trúc mới (Architecture V2)

    pip install bpy numpy pillow
    cd tools/blender-architecture
    python3 build.py school    # campus | town | farm, mỗi bộ khoảng 8 giây → models/architecture/<bộ>.glb
    python3 build.py town study,arena   # chỉ thử vài mô hình (tệp ra chỉ chứa các mô hình đó)
    python3 textures.py        # tám vân dùng chung → detail.webp

- `kit.py`: bộ khung, chỉ cần numpy. Khối bo cạnh, tường khoét lỗ thật, cửa sổ, cửa, cột, lan can, mái dốc, mái bốn dốc, vòm, bậc, mái bạt, đèn, bồn cây, kệ sách, máy lạnh, ống.
- `school.py`: gian lớp học, hành lang, cầu thang, mái, bảy loại phòng. `campus.py`: cổng, phòng tin học, nhà thi đấu, đồ quảng trường. `town.py`: đảo chính, nhà riêng, cầu, bến câu. `farm.py`: nông trại, cửa hàng, trạm xe (bố cục và kích thước do Codex đề xuất).
- `build.py`: dựng ba mức chi tiết, nướng bóng khe bằng Cycles vào màu đỉnh, xuất GLB.
- Màu đỉnh: RGB là màu, alpha là mã chất liệu (bảng `MAT`). Chất liệu `tint` và `tinttile` nhân với màu riêng của từng công trình lúc đặt.
- Trục như trong game: x ngang, y lên, z ra trước, mét. Kích thước phải khớp vật cản trong `school.js` và `map.js`; xem `docs/ARCHITECTURE_AUDIT.md`.
- Xem thử: mở `src/ic3/world/arch-studio.html`.
