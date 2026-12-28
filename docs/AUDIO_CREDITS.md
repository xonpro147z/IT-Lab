# Nguồn âm thanh (2.15.0)

Mọi tệp nằm trong `src/ic3/world/audio/` (166 tệp OGG, khoảng 2,7 MB), đi kèm ứng dụng. Đảo không tải âm thanh từ Internet khi chạy. Tệp do `tools/audio/build_bank.py` tạo lại được từ các nguồn dưới đây.

## Vòng lặp môi trường và xe

| Tên trong đảo | Tệp gốc | Tác giả | Giấy phép | Đã sửa | Dùng ở |
|---|---|---|---|---|---|
| `sea` | [Waves on a sand bar](https://freesound.org/s/459813/) | plantmonkey (Freesound) | CC0 1.0 | cắt 13 giây, lọc trầm, nối vòng | sóng vỗ bờ |
| `birds` | [Park ambience - mostly birds](https://freesound.org/s/274175/) | Mafon2 (Freesound) | CC0 1.0 | cắt 13 giây, lọc dưới 900 Hz, nối vòng | chim trong công viên |
| `leaves` | [Soft Wind in the Trees - Leaves rustle](https://freesound.org/s/751473/) | Borgory (Freesound) | CC0 1.0 | cắt 13 giây, nối vòng | lá và gió |
| `stream` | [Forest river flows over rocks.wav](https://freesound.org/s/442478/) | BonnyOrbit (Freesound) | CC0 1.0 | cắt 9 giây, nối vòng | suối |
| `fall` | [Little Waterfall in Stream.m4a](https://freesound.org/s/569457/) | ciccarelli (Freesound) | CC0 1.0 | cắt 9 giây, nối vòng | thác, đài phun nước |
| `cricket` | [AMBIENCE NIGHT FIELD CRICKET 01.wav](https://freesound.org/s/175020/) | sengjinn (Freesound) | CC0 1.0 | cắt 10 giây, nối vòng | dế ban đêm |
| `rain` | [Rain.wav](https://freesound.org/s/341846/) | softcoresoft (Freesound) | CC0 1.0 | cắt 11 giây, lọc trầm, nối vòng | mưa |
| `pcfan` | [Ambience: Computer Fan](https://freesound.org/s/475334/) | Sheyvan (Freesound) | CC0 1.0 | cắt 5 giây, nối vòng | quạt máy tính ở phòng tin học |
| `engine` | [Car Engine Idling.wav](https://freesound.org/s/154758/) | jpkweli (Freesound) | CC0 1.0 | cắt 3 giây, nối vòng, đổi cao độ theo vòng tua | ô tô |
| `moped` | [engine-idle.wav](https://freesound.org/s/222804/) | gthall (Freesound) | CC0 1.0 | cắt 2,6 giây, nối vòng | xe tay ga, xe đua |
| `wheel` | [bike-wheel-free-looped.flac](https://freesound.org/s/274481/) | yurkobb (Freesound) | CC0 1.0 | nối vòng, lọc | xe đạp |
| `skate` | [Skateboard rolling down concrete ramp.wav](https://freesound.org/s/243765/) | Bruno_Garcez (Freesound) | CC0 1.0 | cắt 2,2 giây, nối vòng | ván trượt, xe trượt |
| `fire` | campfire-1 trong gói game-sound-effects | tác giả trên OpenGameArt, gói không ghi tên từng người | CC0 1.0 | nối vòng | lửa trại |

## Hiệu ứng ngắn

Lấy từ gói npm [game-sound-effects 0.2](https://www.npmjs.com/package/game-sound-effects) (tập hợp lại các bộ CC0). Tất cả là **CC0 1.0**. Đã sửa: cắt lặng, lọc, cân độ to, chuyển OGG.

| Tên | Tệp gốc | Tác giả | Dùng ở |
|---|---|---|---|
| `grass` | footstep_grass 0–4, Impact Sounds | [Kenney](https://kenney.nl) | bước trên cỏ |
| `sand` | footstep_snow 0–4, Impact Sounds | [Kenney](https://kenney.nl) | bước trên cát |
| `wood` | footstep_wood 0–4, Impact Sounds | [Kenney](https://kenney.nl) | bước trên gỗ, cầu |
| `stone` | footstep_concrete 0–4, Impact Sounds | [Kenney](https://kenney.nl) | bước trên đường, gạch, đá |
| `floor` | footstep_carpet 0–4, Impact Sounds | [Kenney](https://kenney.nl) | bước trong lớp học |
| `dirt` | footstep 00–08, RPG Audio | [Kenney](https://kenney.nl) | bước trên đất |
| `knock` | impactWood_light, Impact Sounds | [Kenney](https://kenney.nl) | nút bấm |
| `plank` | impactPlank_medium, Impact Sounds | [Kenney](https://kenney.nl) | ngồi ghế, quân cờ |
| `soft` | impactSoft_medium, Impact Sounds | [Kenney](https://kenney.nl) | tiếp đất, xuống xe |
| `kickball` | impactSoft_heavy, Impact Sounds | [Kenney](https://kenney.nl) | đá bóng, húc phao |
| `metal` | impactMetal_light, Impact Sounds | [Kenney](https://kenney.nl) | cột gôn, vành rổ, lên xe |
| `bump` | impactPlate_light, Impact Sounds | [Kenney](https://kenney.nl) | va chạm nhẹ |
| `door` | doorOpen_1, doorClose_2, RPG Audio | [Kenney](https://kenney.nl) | vào, ra nhà |
| `page` | bookFlip 1–3, RPG Audio | [Kenney](https://kenney.nl) | chuyển mục |
| `coins` | handleCoins, RPG Audio | [Kenney](https://kenney.nl) | nhận xu, vật phẩm |
| `cloth` | cloth 1 và 3, RPG Audio | [Kenney](https://kenney.nl) | thay đồ, nhảy, lên xe |
| `creak` | creak 2–3, RPG Audio | [Kenney](https://kenney.nl) | xích đu |
| `card` | card-slide, Casino Audio | [Kenney](https://kenney.nl) | đánh bài màu |
| `chip` | chip-lay, Casino Audio | [Kenney](https://kenney.nl) | đặt quân |
| `dice` | dice-throw, Casino Audio | [Kenney](https://kenney.nl) | cờ tỉ phú |
| `wade` | splash 1–3 | tác giả trên OpenGameArt (gói không ghi tên từng người) | lội nước, phao rơi |
| `splash` | splash 4–5 | tác giả trên OpenGameArt (gói không ghi tên từng người) | nhảy xuống nước |
| `gull` | seagull 1–3 | tác giả trên OpenGameArt (gói không ghi tên từng người) | hải âu |
| `bubble` | bubbles 1 và 3 | tác giả trên OpenGameArt (gói không ghi tên từng người) | cá cắn câu |
| `thunder` | thunder-1 | tác giả trên OpenGameArt (gói không ghi tên từng người) | sấm |
| `typing` | typing-1 | tác giả trên OpenGameArt (gói không ghi tên từng người) | gõ phím ở phòng tin học |
| `applause` | applause-1 | tác giả trên OpenGameArt (gói không ghi tên từng người) | khán giả |
| `bell` | bicycle_bell-1 | tác giả trên OpenGameArt (gói không ghi tên từng người) | chuông xe đạp |
| `carstart` | car_start-1 | tác giả trên OpenGameArt (gói không ghi tên từng người) | nổ máy |
| `skid` | tire_skid 1–2 | tác giả trên Freesound qua bộ FSD50K (gói không ghi tên từng người) | phanh, trượt bánh |
| `frog` | frog 1–2 | tác giả trên OpenGameArt (gói không ghi tên từng người) | ếch gần suối |
| `leaf` | leaves 1–3 | tác giả trên OpenGameArt (gói không ghi tên từng người) | lá xào xạc, thu hoạch |
| `whoosh` | whoosh 1–3 | tác giả trên OpenGameArt (gói không ghi tên từng người) | quăng cần, tăng tốc |

## Nhạc cụ

61 nốt mẫu của soundfont **FluidR3 GM** (Frank Wen), bản tách nốt của Benjamin Gleitzman, dự án [midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts). Giấy phép **[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/us/)**: được dùng và phân phối, bắt buộc ghi công như ở đây (tên FluidR3 cũng hiện trong Cài đặt, mục Âm thanh). Đã sửa: cắt ngắn, cân độ to, chuyển OGG.

| Tên | Nhạc cụ gốc |
|---|---|
| `marimba` | marimba |
| `vibraphone` | vibraphone |
| `guitar` | acoustic_guitar_nylon |
| `kalimba` | kalimba |
| `steel` | steel_drums |
| `musicbox` | music_box |
| `ocarina` | ocarina |
| `epiano` | electric_piano_1 |
| `bass` | acoustic_bass |
| `strings` | string_ensemble_1 |
| `glock` | glockenspiel |
| `xylo` | xylophone |
| `harp` | orchestral_harp |
| `piano` | acoustic_grand_piano |

## Nhạc và tiếng tự làm

- Bản nhạc "Đảo Rùa Đồng", quảng trường, sân trường, góc học bài, đường đua, đấu trường và các câu nhạc thắng, lên cấp: viết riêng cho IT Island, máy chơi trực tiếp từ nốt nhạc trong `audio-music.js`.
- Jingle Bells, Beethoven, Mozart, Pachelbel, Grieg, dân ca Pháp: tác phẩm đã thuộc phạm vi công cộng, đảo tự phối lại.
- Tiếng con vật, trống, còi, tiếng xe điện, đĩa bay và tiếng dự phòng cho máy 2 GB: tổng hợp bằng WebAudio.

## Chưa dùng

Không dùng âm thanh từ trò chơi khác, không dùng tệp chỉ cho phép phi thương mại, không dùng công cụ tạo nhạc AI trả phí. Mục nào ghi "gói không ghi tên từng người" là em không truy được tác giả cụ thể; giấy phép CC0 không bắt buộc ghi tên nhưng em ghi rõ để thầy/cô biết.
