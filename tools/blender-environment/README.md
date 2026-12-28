# Môi trường mới (Environment V2)

    pip install bpy numpy scipy scikit-image opencv-python-headless
    cd tools/blender-environment
    python3 build.py trees     # khoảng 40 giây → models/environment/trees.glb
    python3 build.py props     # khoảng 2 phút  → models/environment/props.glb
    python3 ground.py          # vân mặt đất    → ground_a.webp, ground_b.webp

- `kit.py`: thân ống cong, cụm lá xếp lớp, tàu dừa, cánh hoa. `trees.py`: số liệu từng loài (Antigravity; riêng hoa và cụm lá rời do Claude).
- `antigravity.py`: đạo cụ và đá, nguyên văn mã Antigravity viết. `props.py` chạy các hàm đó thành lưới.
- `build.py`: dựng trong Blender, giảm lưới, nướng bóng khe bằng Cycles vào màu đỉnh, xuất GLB.
- Màu đỉnh: RGB là màu, alpha là độ lay theo gió (0 đứng yên; 0.0009 đánh dấu lồng đèn).
- Mức `_0`…`_3`: gần → xa. Mức `_4` của cây: khối gọn chỉ dùng đổ bóng.
