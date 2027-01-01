# Ai sửa tệp nào
Mỗi tệp một chủ. Muốn sửa tệp của bên khác thì ghi vào bảng việc, không tự sửa.
| Tệp | Chủ | Ghi chú |
|---|---|---|
| `src/duan/*`, `src/robot/*`, `src/scratch/*`, `src/space/*`, `src/office/{duan-office,exercises-duan,excel-loc,ppt-loc}.js`, `src/ui/{home.js,home.css,nen.js}`, `tools/duan/*` | Claude | 2.25.0 |
| `lan.js`, `ic3main.js`, `quiz/*` | Claude | Chấm điểm, lưu trận. AI khác chỉ đọc |
| `src/ic3/world/play-client.js`, `src/ic3/play-*.js`, `arena-*.js`, `modes-hub.js` | Claude | |
| `src/ic3/world/{grid3d,summit3d,vault3d,energy2d}.js` | Claude, giao cho Antigravity khi A-01 bắt đầu | Không hai bên sửa cùng lúc |
| `tools/blender-architecture/play5.py` | Claude | Nguồn của `play5.glb` |
| `class-live.js`, `safefile.js`, `preload.js`, `src/ic3/teacher-live.*`, `teacher-heat.js`, `heat-calc.js` | Claude | 2.22.0 |
| `help-store.js`, `src/ic3/learn/*`, `teacher-studio.js`, `teacher-hieu.js`, `hieu-calc.js` | Claude | 2.23.0. `learn/learn.css`, `byte.js`, `scenes.js` giao cho Antigravity khi A-10 bắt đầu |
| `web.js`, `web-pair.js`, `live-client.js`, `src/web/*`, `tools/web/*`, `src/ic3/teacher-web.js` | Claude | 2.24.0. `touch.js`, `touch.css` giao cho Antigravity khi A-20 bắt đầu |
| `docs/ai/*` | Claude | |
| `cloud.json`, `.env`, hồ sơ, ví | Thầy cô | Không AI nào đọc |

Bản này chỉ Claude ghi tệp, nên không có xung đột và không cần nhánh riêng.
