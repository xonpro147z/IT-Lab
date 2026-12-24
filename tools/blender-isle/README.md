# Dựng lại models/isle/kit.glb
Thứ tự: `tiles.py` → `ring_paint.py` → `p_sdf.py` → `p_low.py` (Blender) → `p_paint.py` → `kit.py` (Blender). Cần Python (numpy, scipy, scikit-image, Pillow) và gói `bpy` 5.3.
Script đang dùng thư mục `/tmp/h/isle`; ảnh gốc 1K tải từ Poly Haven (leafy_grass, cobblestone_floor_08, white_plaster_02, rock_face_03, farm_soil, japanese_cedar_planks, large_sandstone_blocks) vào `tex/` với tên grass, pave, plas, rock, soil, wood, stone.

Đợt 2: `kit2.py` (Blender) → models/isle/kit2.glb; `animals_sdf.py` (Python) → `animals.py` (Blender) → models/isle/animals.glb. Hai tệp này xuất không kèm ảnh, game lấy ảnh từ kit.glb.

Đợt 4: `pets_sdf.py` (Python, dùng lớp F của animals_sdf.py) → `life.py` (Blender) → models/isle/life.glb: thú tưởng tượng và rau.

Ảnh trang chủ: `home_sdf.py` (Python) → `home_mesh.py` (Blender) → home.glb; `home_scene.py` chụp ảnh PNG, rồi cắt viền và nén WebP vào src/ui/sky.
