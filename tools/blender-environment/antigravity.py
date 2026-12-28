# Đạo cụ và đá: Antigravity (Gemini) viết nguyên văn theo bộ nặn SDF; props.py chạy các hàm này trong Blender.
import math


# --- props.py ---

def lamp(s):
    # Stepped stone base (y: 0.0 - 0.46)
    s.box((0.0, 0.06, 0.0), (0.31, 0.06, 0.31), r=0.025, m='stone_dark', k=0.015)
    s.box((0.0, 0.16, 0.0), (0.25, 0.06, 0.25), r=0.025, m='stone', k=0.02)
    s.ell((0.0, 0.28, 0.0), (0.20, 0.10, 0.20), m='stone_light', k=0.02, e=2.8)
    s.ell((0.0, 0.38, 0.0), (0.145, 0.055, 0.145), m='stone', k=0.02, e=2.6)
    # Corner stone pads
    s.box((0.21, 0.13, 0.21), (0.055, 0.05, 0.055), r=0.02, m='stone_light', k=0.01, mirror=True)
    s.box((0.21, 0.13, -0.21), (0.055, 0.05, 0.055), r=0.02, m='stone_light', k=0.01, mirror=True)
    # Base flange and rivets
    s.ell((0.0, 0.44, 0.0), (0.135, 0.038, 0.135), m='metal_dark', k=0.015, e=2.4)
    for i in range(6):
        a = i * math.pi / 3.0
        s.ell((0.112 * math.cos(a), 0.455, 0.112 * math.sin(a)), (0.025, 0.025, 0.025), m='gold', k=0.008)

    # Tapered metal pole (y: 0.44 - 2.34)
    s.tube(
        [(0.0, 0.44, 0.0), (0.0, 1.05, 0.0), (0.0, 1.75, 0.0), (0.0, 2.34, 0.0)],
        [0.088, 0.072, 0.062, 0.058],
        m='metal', k=0.02
    )
    # Collar rings
    for y_c, rad, col in [
        (0.62, 0.102, 'metal_dark'),
        (0.69, 0.092, 'gold'),
        (1.22, 0.088, 'metal_dark'),
        (1.27, 0.080, 'teal'),
        (1.82, 0.084, 'metal_dark'),
        (2.14, 0.086, 'gold'),
        (2.26, 0.098, 'metal_dark'),
    ]:
        s.ell((0.0, y_c, 0.0), (rad, 0.032, rad), m=col, k=0.012, e=2.2)

    # Subtle vertical pole fluting grooves
    for i in range(4):
        a = i * math.pi / 2.0 + math.pi / 4.0
        s.tube(
            [(0.076 * math.cos(a), 0.78, 0.076 * math.sin(a)),
             (0.066 * math.cos(a), 1.72, 0.066 * math.sin(a))],
            [0.025, 0.025],
            m='metal_dark', k=0.008, op='sub'
        )

    # Curved PCB-style circuit arms (mirrored across x)
    s.tube(
        [(0.06, 1.98, 0.0), (0.20, 2.02, 0.0), (0.31, 2.16, 0.0), (0.46, 2.18, 0.0), (0.50, 2.28, 0.0)],
        [0.036, 0.032, 0.030, 0.028, 0.028],
        m='metal_dark', k=0.015, mirror=True
    )
    s.tube(
        [(0.06, 1.84, 0.0), (0.17, 1.84, 0.0), (0.26, 1.94, 0.0), (0.38, 1.94, 0.0)],
        [0.030, 0.028, 0.027, 0.026],
        m='teal', k=0.012, mirror=True
    )
    s.tube(
        [(0.06, 2.12, 0.0), (0.16, 2.24, 0.0), (0.29, 2.28, 0.0), (0.35, 2.38, 0.0)],
        [0.030, 0.028, 0.027, 0.026],
        m='metal', k=0.012, mirror=True
    )
    # Rounded PCB via pads / nodes
    s.ell((0.50, 2.30, 0.0), (0.048, 0.048, 0.032), m='gold', k=0.01, mirror=True)
    s.ell((0.50, 2.30, 0.0), (0.028, 0.028, 0.038), m='glow', k=0.006, mirror=True)
    s.ell((0.40, 1.94, 0.0), (0.040, 0.040, 0.030), m='gold', k=0.01, mirror=True)
    s.ell((0.35, 2.39, 0.0), (0.034, 0.034, 0.030), m='teal', k=0.01, mirror=True)

    # Lantern base tray (y: 2.32 - 2.45)
    s.box((0.0, 2.35, 0.0), (0.18, 0.038, 0.18), r=0.02, m='metal_dark', k=0.015)
    s.box((0.0, 2.415, 0.0), (0.24, 0.035, 0.24), r=0.02, m='metal_dark', k=0.015)
    s.box((0.0, 2.445, 0.0), (0.21, 0.02, 0.21), r=0.015, m='gold', k=0.01)

    # Glowing 4-sided lantern core (y: 2.45 - 2.80)
    s.ell((0.0, 2.625, 0.0), (0.165, 0.175, 0.165), m='glow', k=0.01, e=3.2)

    # 4 lantern corner struts & horizontal trim
    for sz in (-0.195, 0.195):
        s.tube(
            [(0.195, 2.43, sz), (0.215, 2.64, sz * 1.08), (0.23, 2.83, sz * 1.15)],
            [0.028, 0.026, 0.028],
            m='metal_dark', k=0.01, mirror=True
        )
    s.box((0.0, 2.62, 0.215), (0.21, 0.025, 0.025), r=0.012, m='metal_dark', k=0.008)
    s.box((0.0, 2.62, -0.215), (0.21, 0.025, 0.025), r=0.012, m='metal_dark', k=0.008)
    s.box((0.215, 2.62, 0.0), (0.025, 0.025, 0.21), r=0.012, m='metal_dark', k=0.008, mirror=True)

    # Conical/pyramidal cap + finial (y: 2.80 - 3.00)
    s.box((0.0, 2.825, 0.0), (0.30, 0.028, 0.30), r=0.018, m='metal_dark', k=0.015)
    s.box((0.0, 2.86, 0.0), (0.23, 0.028, 0.23), r=0.018, m='metal', k=0.018)
    s.box((0.0, 2.90, 0.0), (0.15, 0.028, 0.15), r=0.018, m='metal_dark', k=0.018)
    s.ell((0.0, 2.94, 0.0), (0.082, 0.036, 0.082), m='gold', k=0.015, e=2.4)
    s.ell((0.0, 2.975, 0.0), (0.032, 0.025, 0.032), m='gold', k=0.01)


def bench(s):
    # Scrolled stone legs (mirrored at x=±0.72)
    s.box((0.72, 0.055, 0.03), (0.125, 0.055, 0.34), r=0.022, m='stone_dark', k=0.015, mirror=True)
    s.box((0.72, 0.29, 0.04), (0.105, 0.21, 0.26), r=0.025, m='stone', k=0.02, mirror=True)
    # Scrolled front/back volutes
    s.ell((0.72, 0.44, 0.27), (0.115, 0.075, 0.075), m='stone_light', k=0.02, mirror=True)
    s.ell((0.72, 0.17, 0.28), (0.112, 0.068, 0.068), m='stone', k=0.02, mirror=True)
    s.ell((0.72, 0.44, -0.22), (0.115, 0.075, 0.075), m='stone_light', k=0.02, mirror=True)
    # Decorative side recess in each leg
    s.box((0.83, 0.28, 0.04), (0.03, 0.11, 0.13), r=0.015, m='stone_dark', k=0.01, op='sub', mirror=True)
    # Cross stretcher under seat
    s.box((0.0, 0.24, 0.04), (0.64, 0.058, 0.075), r=0.02, m='stone_dark', k=0.018)
    s.ell((0.0, 0.24, 0.04), (0.11, 0.08, 0.095), m='stone', k=0.015, e=2.6)

    # Seat slab: length 2.0 (x: -1..1), depth z: -0.26..0.375, top exactly y=0.62
    s.box((0.0, 0.51, 0.04), (0.94, 0.04, 0.27), r=0.02, m='stone_dark', k=0.015)
    s.box((0.0, 0.555, 0.055), (1.00, 0.065, 0.32), r=0.028, m='stone_light', k=0.018)
    # Center slab seam groove
    s.box((0.0, 0.615, 0.055), (0.016, 0.016, 0.33), r=0.008, m='stone_dark', k=0.005, op='sub')

    # Backrest stone uprights (z=-0.30)
    s.box((0.72, 0.85, -0.30), (0.11, 0.35, 0.075), r=0.025, m='stone_dark', k=0.018, mirror=True)
    s.ell((0.72, 1.20, -0.30), (0.105, 0.05, 0.075), m='stone_light', k=0.015, e=2.4, mirror=True)

    # Backrest slab rising to y=1.25 at z=-0.30
    s.box((0.0, 0.96, -0.30), (0.92, 0.22, 0.068), r=0.026, m='stone', k=0.02)
    s.ell((0.0, 1.15, -0.30), (0.76, 0.10, 0.072), m='stone_light', k=0.025, e=2.8)
    # Carved backrest recessed panel & border bosses
    s.box((0.0, 0.97, -0.23), (0.68, 0.11, 0.025), r=0.012, m='stone_dark', k=0.008, op='sub')
    s.ell((0.0, 0.97, -0.235), (0.085, 0.085, 0.032), m='stone_light', k=0.012)
    s.ell((0.46, 0.97, -0.235), (0.042, 0.042, 0.028), m='stone_light', k=0.01, mirror=True)

    # Softly chipped edges (op='sub')
    for cx, cy, cz, cr in [
        (-0.96, 0.60, 0.35, 0.065),
        (0.38, 0.61, 0.37, 0.052),
        (0.95, 0.59, -0.24, 0.058),
        (-0.56, 1.18, -0.24, 0.060),
        (0.84, 1.16, -0.26, 0.055),
        (-0.74, 0.08, 0.36, 0.050),
    ]:
        s.ell((cx, cy, cz), (cr, cr * 0.72, cr * 0.85), m='stone', k=0.01, R=(0.25, 0.4, 0.15), op='sub')


def bench_wood(s):
    # Metal leg frames (mirrored at x=±0.78)
    s.ell((0.78, 0.035, 0.28), (0.065, 0.035, 0.065), m='metal_dark', k=0.01, e=2.4, mirror=True)
    s.ell((0.78, 0.035, -0.26), (0.065, 0.035, 0.065), m='metal_dark', k=0.01, e=2.4, mirror=True)
    s.tube(
        [(0.78, 0.04, 0.28), (0.78, 0.32, 0.26), (0.78, 0.56, 0.24),
         (0.78, 0.56, -0.22), (0.78, 0.30, -0.24), (0.78, 0.04, -0.26)],
        [0.036, 0.034, 0.036, 0.036, 0.034, 0.036],
        m='metal_dark', k=0.015, mirror=True
    )
    # Angled rear backrest support struts
    s.tube(
        [(0.78, 0.55, -0.22), (0.78, 0.88, -0.30), (0.78, 1.21, -0.32)],
        [0.035, 0.032, 0.030],
        m='metal_dark', k=0.015, mirror=True
    )
    # Decorative side cross scroll
    s.tube(
        [(0.78, 0.26, 0.24), (0.78, 0.36, 0.02), (0.78, 0.26, -0.22)],
        [0.026, 0.026, 0.026],
        m='metal', k=0.012, mirror=True
    )
    # Central lower tie bar & diagonal brace
    s.tube([(-0.78, 0.28, 0.0), (0.78, 0.28, 0.0)], [0.028, 0.028], m='metal_dark', k=0.012)
    s.tube([(0.0, 0.28, 0.0), (0.0, 0.55, 0.16)], [0.026, 0.026], m='metal', k=0.01)
    s.tube([(0.0, 0.28, 0.0), (0.0, 0.55, -0.16)], [0.026, 0.026], m='metal', k=0.01)

    # 5 wooden seat slats (length 2.0, top y=0.62)
    seat_zs = [-0.20, -0.075, 0.05, 0.175, 0.30]
    seat_cols = ['wood', 'wood_light', 'wood', 'wood_light', 'wood']
    for i, sz in enumerate(seat_zs):
        s.box((0.0, 0.59, sz), (1.00, 0.030, 0.052), r=0.018, m=seat_cols[i], k=0.012)
        # Bolts fixing slat to metal frame
        s.ell((0.78, 0.612, sz), (0.025, 0.018, 0.025), m='gold', k=0.005, mirror=True)
    # Slight decorative wood center band underneath
    s.box((0.0, 0.555, 0.05), (0.06, 0.026, 0.28), r=0.012, m='wood_dark', k=0.01)

    # 3 wooden backrest slats reaching y=1.25 at z≈-0.30
    back_specs = [
        (0.81, -0.285, 0.078, 'wood_light'),
        (0.99, -0.300, 0.078, 'wood'),
        (1.17, -0.312, 0.080, 'wood_light'),
    ]
    for by, bz, bh, col in back_specs:
        s.box((0.0, by, bz), (1.00, bh, 0.030), r=0.018, m=col, k=0.012, R=(-0.09, 0.0, 0.0))
        s.ell((0.78, by, bz + 0.028), (0.025, 0.025, 0.018), m='gold', k=0.005, mirror=True)
    # Subtle plank grain groove on top backrest slat
    s.box((0.0, 1.17, -0.285), (0.70, 0.015, 0.016), r=0.008, m='wood_dark', k=0.005, op='sub')

    # Curved metal armrests with wooden pads (mirrored at x=±0.86)
    s.tube(
        [(0.80, 0.90, -0.28), (0.88, 0.87, -0.14), (0.88, 0.84, 0.14),
         (0.86, 0.72, 0.25), (0.78, 0.56, 0.24)],
        [0.030, 0.028, 0.028, 0.028, 0.032],
        m='metal', k=0.015, mirror=True
    )
    s.box((0.88, 0.87, 0.01), (0.048, 0.024, 0.18), r=0.016, m='wood_dark', k=0.01, mirror=True)


def bin(s):
    # Heavy stone/metal base plinth (y: 0.0 - 0.11)
    s.box((0.0, 0.045, 0.0), (0.55, 0.045, 0.29), r=0.022, m='stone_dark', k=0.015)
    s.box((0.0, 0.095, 0.0), (0.51, 0.028, 0.26), r=0.015, m='metal_dark', k=0.012)

    # Two sorting compartments: teal (left), sun (right)
    for sx, col, badge_col in [(-0.255, 'teal', 'cream'), (0.255, 'sun', 'cream')]:
        s.box((sx, 0.46, 0.0), (0.235, 0.35, 0.24), r=0.042, m=col, k=0.018)
        # Recessed front & back panels
        s.box((sx, 0.42, 0.245), (0.16, 0.20, 0.025), r=0.012, m=col, k=0.008, op='sub')
        s.box((sx, 0.42, -0.245), (0.16, 0.20, 0.025), r=0.012, m=col, k=0.008, op='sub')
        # Front sorting icon badge
        s.ell((sx, 0.43, 0.228), (0.088, 0.088, 0.026), m=badge_col, k=0.008)
        # Corner rivets
        for rx in (-0.18, 0.18):
            s.ell((sx + rx, 0.17, 0.232), (0.025, 0.025, 0.020), m='gold', k=0.006)
            s.ell((sx + rx, 0.72, 0.232), (0.025, 0.025, 0.020), m='gold', k=0.006)

    # Abstract chunky symbol inside each badge
    s.ell((-0.255, 0.43, 0.246), (0.032, 0.046, 0.018), m='navy', k=0.005)
    s.box((0.255, 0.43, 0.246), (0.032, 0.032, 0.018), r=0.010, m='coral', k=0.005, R=(0.0, 0.0, 0.785))

    # Center metal frame divider & outer trim bands
    s.box((0.0, 0.46, 0.0), (0.036, 0.36, 0.255), r=0.016, m='metal_dark', k=0.012)
    s.box((0.0, 0.79, 0.0), (0.515, 0.032, 0.262), r=0.016, m='metal_dark', k=0.012)
    s.box((0.0, 0.145, 0.0), (0.515, 0.026, 0.262), r=0.014, m='metal', k=0.012)

    # Domed lids rising to y=1.15 with recessed disposal mouths
    for sx, col in [(-0.255, 'teal'), (0.255, 'sun')]:
        s.ell((sx, 0.87, 0.0), (0.235, 0.28, 0.245), m=col, k=0.018, e=2.6)
        # Cut off bottom half cleanly inside body band
        # Disposal mouth recess on upper front face
        s.box((sx, 0.96, 0.205), (0.125, 0.068, 0.085), r=0.026, m='metal_dark', k=0.012, op='sub', R=(-0.38, 0.0, 0.0))
        # Dark recessed interior plate
        s.box((sx, 0.95, 0.155), (0.115, 0.060, 0.030), r=0.016, m='metal_dark', k=0.008, R=(-0.38, 0.0, 0.0))
        # Beveled cream lip frame around disposal mouth
        s.tube(
            [(sx - 0.12, 0.905, 0.228), (sx + 0.12, 0.905, 0.228)],
            [0.025, 0.025],
            m='cream', k=0.008
        )
        # Top grip bar / crown nub
        s.box((sx, 1.132, -0.02), (0.068, 0.018, 0.026), r=0.012, m='metal_dark', k=0.008)

    # Rear hinge rod
    s.tube([(-0.46, 0.82, -0.255), (0.46, 0.82, -0.255)], [0.026, 0.026], m='metal', k=0.01)


def sign(s):
    # Stepped stone base (y: 0.0 - 0.36)
    s.ell((0.0, 0.08, 0.0), (0.36, 0.10, 0.36), m='stone_dark', k=0.02, e=2.8)
    s.ell((0.0, 0.21, 0.0), (0.27, 0.11, 0.27), m='stone', k=0.02, e=2.6)
    s.ell((0.0, 0.32, 0.0), (0.19, 0.065, 0.19), m='stone_light', k=0.018, e=2.4)
    # Side accent stones & moss dab
    s.ell((0.26, 0.07, 0.14), (0.11, 0.08, 0.10), m='stone', k=0.02)
    s.ell((-0.24, 0.06, -0.15), (0.10, 0.07, 0.09), m='stone_light', k=0.02)
    s.ell((0.18, 0.24, 0.16), (0.12, 0.045, 0.10), m='moss', k=0.01, op='paint')

    # Wooden main post (y: 0.28 - 2.54)
    s.box((0.0, 1.41, 0.0), (0.095, 1.13, 0.095), r=0.032, m='wood', k=0.015)
    # Iron base collar and mid bands
    s.box((0.0, 0.42, 0.0), (0.115, 0.045, 0.115), r=0.02, m='metal_dark', k=0.01)
    s.box((0.0, 1.05, 0.0), (0.108, 0.032, 0.108), r=0.015, m='metal_dark', k=0.008)
    # Vertical wood groove lines
    s.box((0.095, 0.85, 0.0), (0.016, 0.30, 0.016), r=0.008, m='wood_dark', k=0.005, op='sub', mirror=True)

    # Small finial cap reaching y=2.70
    s.box((0.0, 2.54, 0.0), (0.155, 0.036, 0.155), r=0.022, m='wood_dark', k=0.015)
    s.box((0.0, 2.59, 0.0), (0.115, 0.032, 0.115), r=0.02, m='wood_light', k=0.012)
    s.ell((0.0, 2.655, 0.0), (0.068, 0.048, 0.068), m='gold', k=0.012)

    # 3 blank smooth arrow boards (left / right / left-right alternating)
    def arrow_board(yc, side, yaw, length, face_col, rim_col):
        cx = side * (length * 0.42)
        cy = yc
        cz = 0.095 * math.sin(yaw) * 0.4
        # Smooth main body (faces left completely clean)
        s.box((cx, cy, cz), (length * 0.42, 0.135, 0.032), r=0.018, m=face_col, k=0.012, R=(0.0, yaw, 0.0))
        # Subtle wood_dark top/bottom trim bevel
        s.box((cx, cy + 0.125, cz), (length * 0.40, 0.020, 0.036), r=0.012, m=rim_col, k=0.008, R=(0.0, yaw, 0.0))
        s.box((cx, cy - 0.125, cz), (length * 0.40, 0.020, 0.036), r=0.012, m=rim_col, k=0.008, R=(0.0, yaw, 0.0))
        # Pointed arrow tip
        tip_local = side * (length * 0.80)
        tx = tip_local * math.cos(yaw)
        tz = -tip_local * math.sin(yaw) + cz
        s.box((tx, cy, tz), (0.11, 0.11, 0.030), r=0.018, m=face_col, k=0.012, R=(0.0, yaw, 0.785))
        # Fastening pegs at post side (kept near x=0, away from smooth board face)
        s.ell((side * 0.04, cy + 0.055, 0.06), (0.026, 0.026, 0.026), m='gold', k=0.006)
        s.ell((side * 0.04, cy - 0.055, 0.06), (0.026, 0.026, 0.026), m='gold', k=0.006)

    arrow_board(2.14, 1.0, 0.14, 0.90, 'wood_light', 'wood_dark')
    arrow_board(1.74, -1.0, -0.20, 1.02, 'cream', 'wood_dark')
    arrow_board(1.34, 1.0, -0.10, 0.84, 'wood_light', 'teal')

    # Climbing vine wrapping lower post (clear of board faces)
    vine_pts = []
    vine_rs = []
    for i in range(13):
        t = i / 12.0
        ang = t * math.pi * 2.7 + 0.4
        rr = 0.135 - t * 0.012
        vine_pts.append((rr * math.cos(ang), 0.24 + t * 1.18, rr * math.sin(ang)))
        vine_rs.append(0.028 - t * 0.003)
    s.tube(vine_pts, vine_rs, m='leaf', k=0.012)
    # Chunky vine leaves & 2 tiny flower buds
    for i in (2, 4, 6, 8, 10, 12):
        px, py, pz = vine_pts[i]
        ang = math.atan2(pz, px)
        col = 'leaf_light' if i % 4 == 0 else 'leaf'
        s.ell(
            (px + 0.06 * math.cos(ang), py + 0.02, pz + 0.06 * math.sin(ang)),
            (0.068, 0.026, 0.048), m=col, k=0.01, R=(0.25, -ang, 0.3)
        )
    s.ell((0.17, 0.62, 0.10), (0.042, 0.042, 0.042), m='flower_pink', k=0.008)
    s.ell((-0.15, 0.96, 0.12), (0.040, 0.040, 0.040), m='flower_yellow', k=0.008)


def planter(s):
    # Stone foot ring (y: 0.0 - 0.10)
    s.ell((0.0, 0.055, 0.0), (0.68, 0.065, 0.68), m='stone_dark', k=0.02, e=2.8)
    # Main stone bowl (y: 0.08 - 0.48)
    s.ell((0.0, 0.27, 0.0), (0.71, 0.22, 0.71), m='stone', k=0.025, e=2.6)
    # Subtle carved vertical flutes around the belly
    for i in range(12):
        a = i * math.pi / 6.0
        s.tube(
            [(0.72 * math.cos(a), 0.16, 0.72 * math.sin(a)),
             (0.73 * math.cos(a), 0.40, 0.73 * math.sin(a))],
            [0.032, 0.032],
            m='stone_dark', k=0.01, op='sub'
        )
    # Thick outer stone rim: radius 0.75, top height 0.55
    s.ell((0.0, 0.495, 0.0), (0.75, 0.055, 0.75), m='stone_light', k=0.02, e=2.8)
    # Rim recess + full soil mound
    s.ell((0.0, 0.54, 0.0), (0.62, 0.065, 0.62), m='soil', k=0.015, op='sub', e=2.5)
    s.ell((0.0, 0.495, 0.0), (0.61, 0.078, 0.61), m='soil', k=0.02, e=2.2)
    # Decorative soil lumps
    for i in range(6):
        a = i * math.pi / 3.0 + 0.3
        s.ell((0.36 * math.cos(a), 0.545, 0.36 * math.sin(a)), (0.085, 0.036, 0.075), m='soil', k=0.015)

    # Ring of lush rounded leaves (y: 0.54 - 0.88)
    for i in range(10):
        a = i * math.pi / 5.0 + 0.18
        rad = 0.40 + (i % 2) * 0.11
        col = 'leaf_light' if i % 2 == 0 else 'leaf'
        s.ell(
            (rad * math.cos(a), 0.63 + (i % 3) * 0.035, rad * math.sin(a)),
            (0.145, 0.035, 0.095), m=col, k=0.012,
            R=(0.35, -a, 0.52)
        )
    # 11 flowers (strictly within 9-12) rising up to y=1.00
    flower_data = [
        (0.00, 0.00, 0.94, 'flower_pink', 'sun', 0.085),
        (0.24, 0.18, 0.91, 'flower_yellow', 'cream', 0.078),
        (-0.26, 0.15, 0.89, 'flower_white', 'sun', 0.076),
        (0.14, -0.27, 0.95, 'flower_purple', 'flower_yellow', 0.082),
        (-0.18, -0.24, 0.87, 'flower_pink', 'cream', 0.072),
        (0.42, -0.05, 0.82, 'flower_white', 'sun', 0.068),
        (-0.44, -0.04, 0.83, 'flower_yellow', 'cream', 0.070),
        (0.32, 0.36, 0.78, 'flower_purple', 'sun', 0.065),
        (-0.33, 0.34, 0.79, 'flower_pink', 'cream', 0.065),
        (0.05, 0.43, 0.80, 'flower_yellow', 'coral', 0.066),
        (-0.04, -0.45, 0.81, 'flower_white', 'flower_yellow', 0.066),
    ]
    for fx, fz, fy, pcol, ccol, pr in flower_data:
        s.tube(
            [(fx * 0.72, 0.51, fz * 0.72), (fx * 0.90, (0.52 + fy) * 0.5, fz * 0.90), (fx, fy - 0.02, fz)],
            [0.028, 0.026, 0.025],
            m='leaf', k=0.01
        )
        # 5 chunky rounded petals
        for p in range(5):
            pa = p * 2.0 * math.pi / 5.0 + fx * 2.0
            s.ell(
                (fx + pr * 0.72 * math.cos(pa), fy, fz + pr * 0.72 * math.sin(pa)),
                (pr * 0.52, 0.028, pr * 0.44),
                m=pcol, k=0.008, R=(0.0, -pa, 0.15)
            )
        s.ell((fx, fy + 0.022, fz), (0.036, 0.028, 0.036), m=ccol, k=0.008)


def pot(s):
    # Ceramic foot ring (y: 0.0 - 0.08)
    s.ell((0.0, 0.045, 0.0), (0.21, 0.050, 0.21), m='navy', k=0.015, e=2.6)
    # Main rounded ceramic belly (y: 0.06 - 0.52)
    s.ell((0.0, 0.29, 0.0), (0.31, 0.24, 0.31), m='cream', k=0.022, e=2.2)
    # Decorative colored bands
    s.ell((0.0, 0.33, 0.0), (0.315, 0.032, 0.315), m='teal', k=0.012, e=2.1)
    s.ell((0.0, 0.41, 0.0), (0.295, 0.028, 0.295), m='coral', k=0.012, e=2.1)
    # Border pattern beads around belly
    for i in range(10):
        a = i * math.pi / 5.0
        col = 'gold' if i % 2 == 0 else 'navy'
        s.ell((0.305 * math.cos(a), 0.37, 0.305 * math.sin(a)), (0.034, 0.034, 0.030), m=col, k=0.008)

    # Neck & flared lip rim peaking at y=0.60
    s.ell((0.0, 0.51, 0.0), (0.245, 0.065, 0.245), m='cream', k=0.018, e=2.2)
    s.ell((0.0, 0.565, 0.0), (0.285, 0.038, 0.285), m='teal', k=0.016, e=2.4)
    # Inside recess & soil mound
    s.ell((0.0, 0.585, 0.0), (0.215, 0.055, 0.215), m='soil', k=0.012, op='sub')
    s.ell((0.0, 0.535, 0.0), (0.210, 0.060, 0.210), m='soil', k=0.015)

    # Sturdy curving tropical stems & broad soft leaves reaching y=1.25
    stems = [
        (0.0, 0.0, 0.04, 0.02, 1.15, 0.22, 0.16, 0.13, 'leaf_light'),
        (0.24, 0.12, 0.15, 0.08, 1.02, 0.19, 0.13, 0.45, 'leaf'),
        (-0.22, 0.16, -0.14, 0.10, 0.96, 0.18, 0.12, 2.35, 'leaf_light'),
        (0.18, -0.22, 0.12, -0.14, 1.06, 0.19, 0.13, -0.88, 'leaf'),
        (-0.18, -0.20, -0.12, -0.13, 0.92, 0.17, 0.12, -2.30, 'leaf_light'),
        (0.32, -0.04, 0.18, -0.02, 0.80, 0.16, 0.11, -0.10, 'leaf'),
        (-0.30, -0.02, -0.16, -0.01, 0.78, 0.16, 0.11, 3.05, 'leaf'),
        (0.0, 0.29, 0.0, 0.16, 0.76, 0.15, 0.11, 1.57, 'leaf_light'),
    ]
    for lx, lz, bx, bz, ly, lr, lw, yaw, col in stems:
        s.tube(
            [(0.0, 0.54, 0.0), (bx, 0.54 + (ly - 0.54) * 0.58, bz), (lx, ly - 0.04, lz)],
            [0.030, 0.027, 0.025],
            m='leaf', k=0.012
        )
        s.ell((lx, ly, lz), (lr, 0.032, lw), m=col, k=0.014, R=(0.28, -yaw, 0.35))
    # Top central sprout leaf touching y=1.25
    s.tube([(0.0, 0.56, 0.0), (-0.02, 0.92, 0.0), (0.02, 1.18, -0.01)], [0.030, 0.027, 0.025], m='leaf', k=0.01)
    s.ell((0.02, 1.21, -0.01), (0.075, 0.042, 0.048), m='leaf_light', k=0.01, R=(0.2, 0.4, 0.85))


def fence(s):
    # 2 round posts at x=±0.90 (mirrored), height 1.05
    s.ell((0.90, 0.07, 0.0), (0.125, 0.075, 0.125), m='stone_dark', k=0.015, e=2.5, mirror=True)
    s.tube([(0.90, 0.10, 0.0), (0.90, 0.94, 0.0)], [0.095, 0.090], m='wood', k=0.02, mirror=True)
    # Neck groove & rounded cap reaching y=1.05
    s.ell((0.90, 0.93, 0.0), (0.102, 0.026, 0.102), m='wood_dark', k=0.01, op='sub', mirror=True)
    s.ell((0.90, 0.99, 0.0), (0.108, 0.060, 0.108), m='wood_dark', k=0.015, mirror=True)
    # Metal strap bands near base
    s.ell((0.90, 0.22, 0.0), (0.102, 0.026, 0.102), m='metal_dark', k=0.008, mirror=True)

    # 2 slightly curved horizontal rails spanning x=-1.0..1.0 (length 2.0)
    s.tube(
        [(-1.00, 0.72, 0.0), (-0.50, 0.76, 0.015), (0.0, 0.78, 0.02),
         (0.50, 0.76, 0.015), (1.00, 0.72, 0.0)],
        [0.058, 0.060, 0.062, 0.060, 0.058],
        m='wood_light', k=0.018, flat=((0.0, 0.0, 1.0), 0.58)
    )
    s.tube(
        [(-1.00, 0.36, 0.0), (-0.50, 0.33, -0.012), (0.0, 0.32, -0.015),
         (0.50, 0.33, -0.012), (1.00, 0.36, 0.0)],
        [0.058, 0.060, 0.062, 0.060, 0.058],
        m='wood_light', k=0.018, flat=((0.0, 0.0, 1.0), 0.58)
    )
    # Wooden mortise pegs & rivet joints
    for ry in (0.72, 0.36):
        s.ell((0.90, ry, 0.095), (0.028, 0.028, 0.024), m='wood_dark', k=0.006, mirror=True)
        s.ell((0.90, ry, -0.095), (0.028, 0.028, 0.024), m='wood_dark', k=0.006, mirror=True)


def board(s):
    # Stone footing bases (mirrored at x=±0.94)
    s.box((0.94, 0.09, 0.0), (0.145, 0.09, 0.175), r=0.028, m='stone_dark', k=0.015, mirror=True)
    s.box((0.94, 0.21, 0.0), (0.12, 0.055, 0.14), r=0.022, m='stone', k=0.015, mirror=True)

    # 2 main vertical wooden posts
    s.box((0.94, 1.08, 0.0), (0.088, 0.88, 0.088), r=0.026, m='wood_dark', k=0.015, mirror=True)
    # Lower & upper frame crossbeams
    s.box((0.0, 0.62, 0.0), (0.94, 0.072, 0.075), r=0.022, m='wood_dark', k=0.015)
    s.box((0.0, 1.82, 0.0), (0.94, 0.072, 0.075), r=0.022, m='wood_dark', k=0.015)
    # Metal corner brackets & rivets
    for by in (0.62, 1.82):
        s.box((0.88, by, 0.082), (0.055, 0.055, 0.020), r=0.010, m='metal_dark', k=0.008, mirror=True)
        s.ell((0.88, by, 0.098), (0.025, 0.025, 0.016), m='gold', k=0.005, mirror=True)

    # Flat notice board backing & 'cream' face strictly at z=0.06
    s.box((0.0, 1.22, -0.02), (0.86, 0.56, 0.05), r=0.018, m='wood', k=0.012)
    s.box((0.0, 1.22, 0.01), (0.82, 0.51, 0.05), r=0.015, m='cream', k=0.008)

    # Pinned colorful paper notes resting against z=0.06
    notes = [
        (-0.46, 1.38, 0.16, 0.19, 0.08, 'white', 'coral'),
        (0.02, 1.41, 0.17, 0.18, -0.06, 'sun', 'teal'),
        (0.49, 1.35, 0.15, 0.18, 0.10, 'teal', 'gold'),
        (-0.34, 0.99, 0.18, 0.15, -0.07, 'flower_pink', 'white'),
        (0.28, 0.97, 0.21, 0.16, 0.05, 'white', 'navy'),
    ]
    for nx, ny, hw, hh, ang, ncol, pcol in notes:
        s.box((nx, ny, 0.064), (hw, hh, 0.014), r=0.008, m=ncol, k=0.004, R=(0.0, 0.0, ang))
        # Thumbtack pin near top of note
        px = nx - math.sin(ang) * (hh * 0.70)
        py = ny + math.cos(ang) * (hh * 0.70)
        s.ell((px, py, 0.084), (0.028, 0.028, 0.022), m=pcol, k=0.005)

    # Small chalk/pin tray shelf along bottom frame
    s.box((0.0, 0.59, 0.105), (0.76, 0.032, 0.052), r=0.014, m='wood', k=0.01)
    s.ell((-0.24, 0.635, 0.11), (0.042, 0.024, 0.025), m='white', k=0.005)
    s.ell((0.18, 0.635, 0.11), (0.038, 0.024, 0.025), m='sun', k=0.005)

    # Gable roof: width 2.2 (x: -1.1..1.1), peak y=2.30
    s.box((0.0, 2.09, 0.16), (1.10, 0.048, 0.26), r=0.022, m='coral', k=0.015, R=(0.48, 0.0, 0.0))
    s.box((0.0, 2.09, -0.16), (1.10, 0.048, 0.26), r=0.022, m='coral', k=0.015, R=(-0.48, 0.0, 0.0))
    # Shingle plank grooves
    for sx in (-0.66, -0.22, 0.22, 0.66):
        s.box((sx, 2.12, 0.18), (0.016, 0.025, 0.25), r=0.008, m='wood_dark', k=0.006, op='sub', R=(0.48, 0.0, 0.0))
        s.box((sx, 2.12, -0.18), (0.016, 0.025, 0.25), r=0.008, m='wood_dark', k=0.006, op='sub', R=(-0.48, 0.0, 0.0))
    # Ridge beam & end caps peaking at y=2.30
    s.box((0.0, 2.24, 0.0), (1.10, 0.060, 0.072), r=0.028, m='wood_dark', k=0.015)
    s.ell((1.06, 2.24, 0.0), (0.042, 0.056, 0.076), m='gold', k=0.012, mirror=True)
    # Angled side rafters
    s.tube([(0.94, 1.84, 0.0), (0.94, 1.98, 0.28)], [0.042, 0.036], m='wood_dark', k=0.01, mirror=True)
    s.tube([(0.94, 1.84, 0.0), (0.94, 1.98, -0.28)], [0.042, 0.036], m='wood_dark', k=0.01, mirror=True)


def bikerack(s):
    # Base plinth spanning 2.4 m along x
    s.box((0.0, 0.035, 0.0), (1.20, 0.035, 0.34), r=0.020, m='stone_dark', k=0.015)
    # Longitudinal steel tie rail linking all 4 loops
    s.tube([(-1.02, 0.16, 0.0), (1.02, 0.16, 0.0)], [0.030, 0.030], m='metal_dark', k=0.012)
    # 4 rounded tube loops reaching top y=0.80
    for i, lx in enumerate((-0.87, -0.29, 0.29, 0.87)):
        s.tube(
            [
                (lx, 0.05, -0.23),
                (lx, 0.56, -0.23),
                (lx, 0.72, -0.15),
                (lx, 0.758, 0.0),
                (lx, 0.72, 0.15),
                (lx, 0.56, 0.23),
                (lx, 0.05, 0.23),
            ],
            [0.042] * 7,
            m='metal', k=0.018
        )
        # Base mounting flanges & bolts
        for fz in (-0.23, 0.23):
            s.ell((lx, 0.078, fz), (0.078, 0.026, 0.078), m='metal_dark', k=0.01, e=2.4)
            s.ell((lx, 0.095, fz + (0.052 if fz > 0 else -0.052)), (0.025, 0.020, 0.025), m='gold', k=0.005)
        # Playful colored top grip collar alternating teal / sun
        grip_col = 'teal' if i % 2 == 0 else 'sun'
        s.tube(
            [(lx, 0.758, -0.07), (lx, 0.758, 0.07)],
            [0.048, 0.048],
            m=grip_col, k=0.01
        )
        # Tie-rail collar sleeve
        s.ell((lx, 0.16, 0.0), (0.048, 0.048, 0.048), m='metal_dark', k=0.008)


def bollard(s):
    # Base circular stone/metal plate (y: 0.0 - 0.085)
    s.ell((0.0, 0.042, 0.0), (0.195, 0.048, 0.195), m='metal_dark', k=0.015, e=2.4)
    for i in range(4):
        a = i * math.pi / 2.0 + math.pi / 4.0
        s.ell((0.155 * math.cos(a), 0.078, 0.155 * math.sin(a)), (0.025, 0.020, 0.025), m='gold', k=0.005)

    # Cream base collar
    s.ell((0.0, 0.115, 0.0), (0.145, 0.055, 0.145), m='cream', k=0.016, e=2.3)
    # Main coral tapered column
    s.tube([(0.0, 0.12, 0.0), (0.0, 0.62, 0.0)], [0.128, 0.116], m='coral', k=0.018)
    # Cream decorative bands
    s.ell((0.0, 0.20, 0.0), (0.130, 0.032, 0.130), m='cream', k=0.01, e=2.2)
    s.ell((0.0, 0.48, 0.0), (0.126, 0.052, 0.126), m='cream', k=0.01, e=2.2)
    # Recessed ring grooves framing top band
    s.ell((0.0, 0.425, 0.0), (0.128, 0.018, 0.128), m='metal_dark', k=0.006, op='sub')
    s.ell((0.0, 0.535, 0.0), (0.126, 0.018, 0.126), m='metal_dark', k=0.006, op='sub')

    # Rounded dome top peaking at y=0.75
    s.ell((0.0, 0.62, 0.0), (0.118, 0.125, 0.118), m='coral', k=0.018)
    s.ell((0.0, 0.728, 0.0), (0.042, 0.025, 0.042), m='cream', k=0.008)


def hedge(s):
    # Low wooden planter box: 2.0 (x) x 0.28 (y) x 0.60 (z)
    s.box((0.0, 0.13, 0.0), (0.98, 0.13, 0.285), r=0.022, m='wood', k=0.015)
    # Horizontal plank groove around sides
    s.box((0.0, 0.13, 0.29), (0.90, 0.016, 0.016), r=0.008, m='wood_dark', k=0.005, op='sub')
    s.box((0.0, 0.13, -0.29), (0.90, 0.016, 0.016), r=0.008, m='wood_dark', k=0.005, op='sub')
    # Corner posts & top rim
    s.box((0.94, 0.15, 0.24), (0.060, 0.15, 0.060), r=0.020, m='wood_dark', k=0.01, mirror=True)
    s.box((0.94, 0.15, -0.24), (0.060, 0.15, 0.060), r=0.020, m='wood_dark', k=0.01, mirror=True)
    s.box((0.0, 0.265, 0.26), (1.00, 0.024, 0.040), r=0.014, m='wood_dark', k=0.01)
    s.box((0.0, 0.265, -0.26), (1.00, 0.024, 0.040), r=0.014, m='wood_dark', k=0.01)
    s.box((0.96, 0.265, 0.0), (0.040, 0.024, 0.30), r=0.014, m='wood_dark', k=0.01, mirror=True)
    # Soil base bed
    s.box((0.0, 0.24, 0.0), (0.90, 0.032, 0.22), r=0.015, m='soil', k=0.01)

    # Trimmed soft hedge core (height up to 0.75) - no s.rough per guidelines
    s.box((0.0, 0.49, 0.0), (0.86, 0.21, 0.22), r=0.10, m='leaf', k=0.04)
    # Deterministic overlapping foliage puffs
    for ix in range(11):
        t = ix / 10.0
        px = -0.80 + t * 1.60
        for row in (-1, 0, 1):
            ang = ix * 1.7 + row * 1.1
            py = 0.48 + (0.14 if row == 0 else 0.01) + 0.035 * math.sin(ang)
            pz = row * 0.155 + 0.025 * math.cos(ang * 1.3)
            rx = 0.145 + 0.025 * math.cos(ang)
            ry = 0.115 + 0.020 * math.sin(ang * 0.9)
            rz = 0.130 + 0.020 * math.cos(ang * 1.5)
            col = 'leaf_light' if (row == 0 and ix % 2 == 0) or (ix + row) % 3 == 0 else 'leaf'
            # Clamp height so top stays right at y=0.75
            if py + ry > 0.75:
                py = 0.75 - ry
            s.ell((px, py, pz), (rx, ry, rz), m=col, k=0.042, R=(0.15 * math.sin(ang), 0.2 * math.cos(ang), 0.0))
    # End cap puffs
    s.ell((0.86, 0.47, 0.0), (0.13, 0.19, 0.21), m='leaf_light', k=0.035, mirror=True)
    # Subtle tiny blossom accents
    for fx, fy, fz, col in [
        (-0.52, 0.67, 0.16, 'flower_pink'),
        (0.18, 0.68, -0.15, 'flower_white'),
        (0.62, 0.63, 0.19, 'flower_pink'),
    ]:
        s.ell((fx, fy, fz), (0.040, 0.036, 0.040), m=col, k=0.01)


def techcrate(s):
    # Corner base feet (y: 0.0 - 0.045)
    for cz in (-0.33, 0.33):
        s.box((0.33, 0.025, cz), (0.068, 0.025, 0.068), r=0.015, m='metal_dark', k=0.01, mirror=True)

    # Core wooden crate body (0.8 x 0.8 x 0.8 overall)
    s.box((0.0, 0.40, 0.0), (0.375, 0.375, 0.375), r=0.025, m='wood', k=0.015)

    # Plank grooves (op='sub') on front/back/sides/lid
    for gy in (0.24, 0.40, 0.56):
        s.box((0.0, gy, 0.382), (0.30, 0.016, 0.016), r=0.008, m='wood_dark', k=0.005, op='sub')
        s.box((0.0, gy, -0.382), (0.30, 0.016, 0.016), r=0.008, m='wood_dark', k=0.005, op='sub')
        s.box((0.382, gy, 0.0), (0.016, 0.016, 0.30), r=0.008, m='wood_dark', k=0.005, op='sub', mirror=True)
    # Lid seam groove
    s.box((0.0, 0.67, 0.0), (0.385, 0.016, 0.385), r=0.008, m='wood_dark', k=0.005, op='sub')

    # Heavy edge metal/wood framing rails
    for sz in (-0.365, 0.365):
        s.box((0.365, 0.40, sz), (0.036, 0.385, 0.036), r=0.018, m='metal_dark', k=0.01, mirror=True)
    for sy in (0.06, 0.765):
        s.box((0.0, sy, 0.365), (0.395, 0.035, 0.036), r=0.016, m='metal_dark', k=0.01)
        s.box((0.0, sy, -0.365), (0.395, 0.035, 0.036), r=0.016, m='metal_dark', k=0.01)
        s.box((0.365, sy, 0.0), (0.036, 0.035, 0.395), r=0.016, m='metal_dark', k=0.01, mirror=True)
    # Corner gusset rivets
    for sy in (0.065, 0.76):
        for sz in (-0.392, 0.392):
            s.ell((0.32, sy, sz), (0.025, 0.025, 0.020), m='gold', k=0.005, mirror=True)

    # Top lid carry bar & side latches
    s.box((0.0, 0.79, 0.0), (0.20, 0.016, 0.20), r=0.012, m='wood_light', k=0.008)
    s.box((0.392, 0.67, 0.0), (0.022, 0.062, 0.088), r=0.012, m='gold', k=0.008, mirror=True)

    # Rounded 'teal' microchip badge on front & back faces
    for sgn in (-1.0, 1.0):
        fz = sgn * 0.388
        s.box((0.0, 0.40, fz), (0.145, 0.145, 0.022), r=0.016, m='metal_dark', k=0.008)
        # Chip pins (gold)
        for off in (-0.085, 0.0, 0.085):
            s.box((off, 0.56, fz), (0.016, 0.032, 0.018), r=0.008, m='gold', k=0.005)
            s.box((off, 0.24, fz), (0.016, 0.032, 0.018), r=0.008, m='gold', k=0.005)
            s.box((0.16, 0.40 + off, fz), (0.032, 0.016, 0.018), r=0.008, m='gold', k=0.005, mirror=True)
        # Main rounded teal die & glowing core
        s.box((0.0, 0.40, sgn * 0.402), (0.120, 0.120, 0.020), r=0.020, m='teal', k=0.008)
        s.ell((0.0, 0.40, sgn * 0.415), (0.044, 0.044, 0.018), m='glow', k=0.006)


# --- rocks.py ---

def rock0(s):
    # Large 3-layer faceted boulder: ~2.2 x 1.5 x 1.8
    # Layer 1: wide grounded base
    s.box((0.0, 0.28, 0.0), (1.02, 0.30, 0.84), r=0.14, m='stone_dark', k=0.08, R=(0.04, 0.16, -0.03))
    s.ell((-0.42, 0.26, 0.34), (0.68, 0.28, 0.56), m='stone', k=0.08, e=2.8, R=(0.05, -0.25, 0.04))
    # Layer 2: mid stepped shoulder
    s.box((0.12, 0.72, -0.06), (0.78, 0.32, 0.64), r=0.14, m='stone', k=0.09, R=(-0.06, -0.22, 0.05))
    s.ell((-0.34, 0.68, 0.12), (0.58, 0.30, 0.50), m='stone_light', k=0.08, e=2.7, R=(0.08, 0.32, -0.05))
    # Layer 3: sculpted upper crown peaking at y=1.50
    s.box((0.05, 1.18, -0.08), (0.54, 0.32, 0.46), r=0.13, m='stone_light', k=0.08, R=(0.08, 0.42, -0.09))
    s.ell((0.28, 1.06, 0.18), (0.40, 0.25, 0.34), m='stone', k=0.07, e=2.8, R=(-0.06, -0.35, 0.08))

    # Crisp chiseled facet cuts (op='sub')
    s.box((1.08, 0.88, 0.42), (0.38, 0.52, 0.50), r=0.06, m='stone', k=0.03, R=(0.24, 0.45, 0.38), op='sub')
    s.box((-0.96, 0.96, -0.26), (0.36, 0.52, 0.52), r=0.06, m='stone', k=0.03, R=(-0.18, -0.35, -0.44), op='sub')
    s.box((0.12, 1.56, 0.48), (0.64, 0.22, 0.34), r=0.05, m='stone', k=0.03, R=(0.52, 0.18, -0.10), op='sub')
    s.box((-0.18, 0.58, -0.94), (0.72, 0.48, 0.30), r=0.05, m='stone', k=0.03, R=(-0.36, 0.12, 0.06), op='sub')

    s.rough(0.055, 2.2, 11)

    # Moss painted on top ledges
    s.ell((0.02, 1.44, -0.10), (0.48, 0.11, 0.38), m='moss', k=0.03, op='paint', R=(0.06, 0.35, -0.05))
    s.ell((-0.44, 0.94, 0.18), (0.42, 0.10, 0.34), m='moss', k=0.03, op='paint', R=(0.08, -0.22, 0.10))
    s.ell((0.52, 0.56, 0.38), (0.36, 0.09, 0.30), m='moss', k=0.03, op='paint', R=(0.04, 0.28, -0.08))


def rock1(s):
    # Cluster of 3 distinct faceted boulders
    # Tall primary boulder
    s.box((-0.28, 0.52, -0.08), (0.52, 0.54, 0.46), r=0.14, m='stone', k=0.07, R=(0.08, 0.38, -0.10))
    s.ell((-0.34, 0.92, -0.12), (0.40, 0.26, 0.36), m='stone_light', k=0.06, e=2.8, R=(-0.05, 0.2, 0.08))
    # Medium side boulder
    s.box((0.52, 0.36, 0.14), (0.44, 0.38, 0.40), r=0.12, m='stone_dark', k=0.07, R=(-0.06, -0.45, 0.12))
    # Smaller front accent boulder
    s.ell((-0.08, 0.24, 0.52), (0.34, 0.25, 0.28), m='stone_light', k=0.06, e=2.9, R=(0.10, 0.58, -0.08))

    # Facet bevel cuts
    s.box((-0.78, 0.86, 0.18), (0.28, 0.44, 0.38), r=0.05, m='stone', k=0.025, R=(0.18, 0.3, -0.42), op='sub')
    s.box((0.88, 0.62, -0.18), (0.26, 0.34, 0.34), r=0.05, m='stone', k=0.025, R=(-0.22, -0.35, 0.36), op='sub')
    s.box((0.18, 1.18, 0.28), (0.40, 0.20, 0.28), r=0.04, m='stone', k=0.025, R=(0.48, 0.15, 0.12), op='sub')

    s.rough(0.045, 2.6, 23)

    # Moss caps
    s.ell((-0.34, 1.10, -0.10), (0.34, 0.10, 0.30), m='moss', k=0.025, op='paint')
    s.ell((0.52, 0.68, 0.14), (0.32, 0.09, 0.28), m='moss', k=0.025, op='paint')
    s.ell((-0.08, 0.44, 0.52), (0.24, 0.07, 0.20), m='moss', k=0.025, op='paint')


def rock2(s):
    # Flat mossy stepping/shelf stone (~1.6 x 0.42 x 1.25)
    s.box((0.0, 0.18, 0.0), (0.76, 0.19, 0.56), r=0.10, m='stone', k=0.05, R=(0.03, 0.22, -0.02))
    s.ell((0.36, 0.16, 0.26), (0.46, 0.16, 0.36), m='stone_light', k=0.05, e=3.0, R=(-0.03, -0.35, 0.04))
    s.ell((-0.42, 0.15, -0.18), (0.42, 0.15, 0.38), m='stone_dark', k=0.05, e=2.8, R=(0.02, 0.45, -0.02))

    # Crisp flat beveled cuts
    s.box((0.78, 0.34, -0.26), (0.24, 0.18, 0.34), r=0.04, m='stone', k=0.02, R=(0.25, 0.4, 0.48), op='sub')
    s.box((-0.74, 0.32, 0.30), (0.22, 0.16, 0.32), r=0.04, m='stone', k=0.02, R=(-0.22, -0.35, -0.45), op='sub')
    s.box((0.0, 0.44, 0.0), (0.86, 0.06, 0.66), r=0.03, m='stone', k=0.02, op='sub')

    s.rough(0.032, 3.0, 37)

    # Generous top moss patches
    s.ell((-0.14, 0.36, -0.05), (0.56, 0.09, 0.40), m='moss', k=0.03, op='paint', R=(0.02, 0.18, 0.0))
    s.ell((0.34, 0.34, 0.20), (0.38, 0.08, 0.28), m='moss', k=0.03, op='paint')


def rock3(s):
    # Tall standing stone monolith (height 1.70)
    s.box((0.0, 0.22, 0.0), (0.46, 0.24, 0.38), r=0.10, m='stone_dark', k=0.06, R=(0.04, 0.14, -0.03))
    s.box((0.02, 0.80, -0.02), (0.36, 0.56, 0.29), r=0.11, m='stone', k=0.06, R=(-0.05, 0.24, 0.06))
    s.box((0.06, 1.38, -0.04), (0.26, 0.32, 0.23), r=0.09, m='stone_light', k=0.06, R=(0.08, -0.18, -0.08))
    # Buttress side rock
    s.ell((-0.34, 0.34, 0.12), (0.24, 0.36, 0.24), m='stone', k=0.05, e=2.8, R=(0.08, 0.32, 0.18))

    # Diagonal chisel facets & carved horizontal cleft
    s.box((0.40, 1.44, 0.22), (0.24, 0.38, 0.24), r=0.04, m='stone', k=0.02, R=(0.28, 0.35, 0.42), op='sub')
    s.box((-0.34, 1.56, -0.16), (0.22, 0.30, 0.26), r=0.04, m='stone', k=0.02, R=(-0.20, -0.25, -0.52), op='sub')
    s.box((0.0, 0.92, 0.28), (0.44, 0.035, 0.06), r=0.015, m='stone', k=0.015, op='sub', R=(0.0, 0.0, 0.12))

    s.rough(0.048, 2.4, 49)

    # Moss tufts on shoulder & crown
    s.ell((0.04, 1.66, -0.04), (0.24, 0.09, 0.20), m='moss', k=0.025, op='paint')
    s.ell((-0.32, 0.64, 0.12), (0.22, 0.08, 0.20), m='moss', k=0.025, op='paint')


def cliff(s):
    # Cliff wall section: width 4.5 (x: -2.25..2.25), height 3.2, depth 1.8 (z: -0.9..0.9)
    # 4 horizontal strata layers with stepped offsets
    s.box((0.0, 0.48, 0.06), (2.22, 0.52, 0.84), r=0.16, m='stone_dark', k=0.10, R=(0.02, 0.04, 0.0))
    s.box((-0.18, 1.24, -0.04), (2.06, 0.46, 0.78), r=0.15, m='stone', k=0.10, R=(-0.02, -0.05, 0.02))
    s.box((0.14, 2.02, -0.10), (2.14, 0.46, 0.74), r=0.15, m='stone_dark', k=0.10, R=(0.03, 0.04, -0.02))
    s.box((0.0, 2.74, -0.12), (2.20, 0.46, 0.76), r=0.16, m='stone_light', k=0.10, R=(-0.01, -0.03, 0.01))

    # Corner buttress boulders anchoring left/right base
    s.ell((-1.78, 0.58, 0.52), (0.58, 0.62, 0.42), m='stone', k=0.09, e=2.9, R=(0.06, 0.28, -0.08))
    s.ell((1.72, 0.64, 0.48), (0.62, 0.68, 0.44), m='stone_dark', k=0.09, e=2.9, R=(-0.05, -0.24, 0.06))
    s.ell((-0.92, 1.62, 0.58), (0.66, 0.28, 0.34), m='stone_light', k=0.08, e=3.0)

    # Horizontal strata clefts & vertical fracture cuts (op='sub')
    s.box((0.0, 0.92, 0.78), (2.28, 0.09, 0.22), r=0.04, m='stone', k=0.04, op='sub')
    s.box((0.20, 1.66, 0.72), (2.18, 0.08, 0.24), r=0.04, m='stone', k=0.04, op='sub')
    s.box((-0.10, 2.38, 0.66), (2.25, 0.09, 0.24), r=0.04, m='stone', k=0.04, op='sub')
    # Vertical angled shear faces
    s.box((-0.68, 1.65, 0.92), (0.20, 1.48, 0.34), r=0.05, m='stone', k=0.03, R=(0.0, 0.22, 0.14), op='sub')
    s.box((1.05, 1.88, 0.88), (0.22, 1.24, 0.32), r=0.05, m='stone', k=0.03, R=(0.0, -0.18, -0.12), op='sub')
    s.box((2.32, 2.55, 0.25), (0.34, 0.82, 0.68), r=0.06, m='stone', k=0.04, R=(0.12, 0.25, 0.32), op='sub')
    s.box((-2.34, 1.38, 0.28), (0.32, 0.76, 0.62), r=0.06, m='stone', k=0.04, R=(-0.10, -0.22, -0.28), op='sub')

    s.rough(0.075, 1.6, 61)

    # Rich moss rim across top edge & ledges
    for i in range(6):
        mx = -1.78 + i * 0.72
        mz = -0.10 + 0.14 * math.sin(i * 1.4)
        s.ell((mx, 3.12, mz), (0.56, 0.16, 0.66), m='moss', k=0.04, op='paint')
    s.ell((-0.92, 1.86, 0.56), (0.62, 0.10, 0.32), m='moss', k=0.03, op='paint')
    s.ell((1.42, 1.28, 0.62), (0.52, 0.10, 0.28), m='moss', k=0.03, op='paint')


def pebbles(s):
    # 7 smooth stylized pebbles within radius 0.50
    specs = [
        (-0.18, 0.085, 0.08, 0.16, 0.09, 0.12, 'stone', 0.35),
        (0.16, 0.070, -0.06, 0.14, 0.075, 0.11, 'stone_light', -0.45),
        (0.02, 0.058, 0.28, 0.11, 0.062, 0.09, 'stone_dark', 0.90),
        (-0.34, 0.052, -0.18, 0.10, 0.056, 0.085, 'stone_light', -0.80),
        (0.32, 0.048, 0.22, 0.095, 0.052, 0.080, 'stone', 0.25),
        (-0.06, 0.062, -0.30, 0.12, 0.066, 0.095, 'stone_dark', 1.15),
        (0.24, 0.040, -0.28, 0.075, 0.044, 0.068, 'stone_light', 0.55),
    ]
    for px, py, pz, rx, ry, rz, col, yaw in specs:
        s.ell((px, py, pz), (rx, ry, rz), m=col, k=0.012, R=(0.06, yaw, -0.05), e=2.2)
    s.rough(0.012, 5.5, 73)


def mushroom(s):
    # 3 cozy stylized mushrooms (heights 0.42, 0.29, 0.18)
    specs = [
        (-0.06, -0.04, 0.33, 0.185, 0.092, 0.062, 0.050, 'mushroom_red', 'cream'),
        (0.19, 0.08, 0.22, 0.135, 0.072, 0.048, -0.055, 'mushroom_red', 'white'),
        (-0.17, 0.16, 0.135, 0.092, 0.050, 0.036, 0.040, 'mushroom_tan', 'cream'),
    ]
    for mx, mz, sh, cr, ch, sr, lean, cap_col, dot_col in specs:
        # Curved stalk
        s.tube(
            [(mx, 0.01, mz), (mx + lean * 0.45, sh * 0.55, mz), (mx + lean, sh, mz)],
            [sr * 1.18, sr * 0.88, sr * 0.82],
            m='cream', k=0.014
        )
        # Stalk base root puff
        s.ell((mx, 0.032, mz), (sr * 1.32, 0.036, sr * 1.25), m='mushroom_tan', k=0.012)
        # Domed cap
        cx = mx + lean
        s.ell((cx, sh + ch * 0.22, mz), (cr, ch, cr), m=cap_col, k=0.016, R=(0.04, 0.0, -lean * 2.2))
        # Hollowed underside rim
        s.ell((cx, sh - ch * 0.34, mz), (cr * 0.78, ch * 0.44, cr * 0.78), m='cream', k=0.01, op='sub')
        # Soft polka-dot spots on cap
        for i in range(4):
            a = i * math.pi / 2.0 + mx * 4.0
            s.ell(
                (cx + cr * 0.55 * math.cos(a), sh + ch * 0.62, mz + cr * 0.55 * math.sin(a)),
                (cr * 0.18, ch * 0.22, cr * 0.18),
                m=dot_col, k=0.006
            )


def shell(s):
    # Scallop fan shell ~0.32 wide with radial ribs
    # Hinge wings ("ears") at back edge
    s.box((0.0, 0.042, -0.105), (0.095, 0.028, 0.042), r=0.018, m='shell_pink', k=0.012)
    # Main curved fan body
    s.ell((0.0, 0.056, 0.02), (0.16, 0.052, 0.14), m='shell', k=0.018, R=(0.14, 0.0, 0.0))
    # 7 radial fan ribs forming scalloped rim
    for i in range(-3, 4):
        ang = i * 0.28
        col = 'shell_pink' if i % 2 == 0 else 'shell'
        s.tube(
            [
                (0.022 * math.sin(ang), 0.048, -0.10),
                (0.088 * math.sin(ang), 0.088, 0.01 * math.cos(ang)),
                (0.142 * math.sin(ang), 0.052, 0.125 * math.cos(ang)),
            ],
            [0.026, 0.032, 0.028],
            m=col, k=0.014
        )
    # Subtle concave underside
    s.ell((0.0, 0.005, 0.03), (0.115, 0.032, 0.10), m='shell', k=0.01, op='sub')


def conch(s):
    # Spiral conch shell length ~0.30
    pts = []
    rs = []
    for i in range(18):
        t = i / 17.0
        ang = t * math.pi * 4.2
        rad = (1.0 - t) * 0.095 + 0.012
        x = rad * math.cos(ang)
        z = -0.11 + t * 0.25
        y = 0.068 + rad * 0.55 * math.sin(ang) + (1.0 - t) * 0.02
        pts.append((x, y, z))
        rs.append(0.058 * (1.0 - t * 0.56) + 0.025)
    s.tube(pts, rs, m='shell', k=0.018)
    # Flared lip opening on front-side
    s.ell((0.065, 0.072, -0.065), (0.088, 0.064, 0.095), m='shell_pink', k=0.018, R=(0.15, -0.45, 0.12))
    s.ell((0.082, 0.060, -0.072), (0.048, 0.036, 0.055), m='shell_pink', k=0.01, op='sub')
    # Chunky ridge knobs along main whorl
    for i in (2, 5, 8, 11):
        px, py, pz = pts[i]
        s.ell((px, py + 0.032, pz), (0.028, 0.028, 0.028), m='shell_pink', k=0.008)


def starfish(s):
    # 5-arm starfish: diameter 0.45 (outer tip radius 0.225), thickness 0.07
    s.ell((0.0, 0.035, 0.0), (0.078, 0.036, 0.078), m='starfish', k=0.016)
    s.ell((0.0, 0.062, 0.0), (0.026, 0.018, 0.026), m='cream', k=0.006)
    for i in range(5):
        a = i * 2.0 * math.pi / 5.0
        bend = 0.08 * (1.0 if i % 2 == 0 else -1.0)
        p0 = (0.04 * math.cos(a), 0.034, 0.04 * math.sin(a))
        p1 = (0.12 * math.cos(a + bend), 0.038, 0.12 * math.sin(a + bend))
        p2 = (0.197 * math.cos(a + bend * 1.4), 0.028, 0.197 * math.sin(a + bend * 1.4))
        s.tube([p0, p1, p2], [0.056, 0.042, 0.028], m='starfish', k=0.018, flat=((0.0, 1.0, 0.0), 0.62))
        # Center spine bead nodules
        s.ell((0.085 * math.cos(a), 0.060, 0.085 * math.sin(a)), (0.025, 0.018, 0.025), m='cream', k=0.006)
        s.ell((0.145 * math.cos(a + bend), 0.055, 0.145 * math.sin(a + bend)), (0.025, 0.016, 0.025), m='shell_pink', k=0.006)


def twig(s):
    # Dry branch ~0.90 long with natural forks
    s.tube(
        [
            (-0.45, 0.032, -0.04),
            (-0.20, 0.068, 0.03),
            (0.06, 0.052, -0.02),
            (0.28, 0.115, 0.05),
            (0.45, 0.165, 0.09),
        ],
        [0.038, 0.034, 0.032, 0.028, 0.025],
        m='wood_dark', k=0.016
    )
    # Left-front secondary fork
    s.tube(
        [(-0.14, 0.065, 0.03), (-0.02, 0.115, 0.18), (0.08, 0.145, 0.25)],
        [0.030, 0.027, 0.025],
        m='wood', k=0.014
    )
    # Back-right secondary fork
    s.tube(
        [(0.12, 0.068, -0.01), (0.22, 0.110, -0.16), (0.30, 0.165, -0.24)],
        [0.029, 0.026, 0.025],
        m='wood', k=0.014
    )
    # Knot swelling & cut end tip
    s.ell((-0.14, 0.068, 0.03), (0.044, 0.040, 0.044), m='wood_dark', k=0.012)
    s.ell((-0.445, 0.032, -0.04), (0.026, 0.032, 0.032), m='wood_light', k=0.008)


def stump(s):
    # Main bark trunk (height 0.50)
    s.tube([(0.0, 0.02, 0.0), (0.0, 0.25, 0.0), (0.0, 0.48, 0.0)], [0.305, 0.268, 0.255], m='wood_dark', k=0.03)
    # 5 radiating buttress roots anchored on y=0
    for i in range(5):
        a = i * 2.0 * math.pi / 5.0 + 0.22
        r_len = 0.44 + (i % 2) * 0.04
        s.tube(
            [
                (0.21 * math.cos(a), 0.19, 0.21 * math.sin(a)),
                (0.32 * math.cos(a + 0.08), 0.09, 0.32 * math.sin(a + 0.08)),
                (r_len * math.cos(a + 0.12), 0.035, r_len * math.sin(a + 0.12)),
            ],
            [0.085, 0.064, 0.040],
            m='wood_dark', k=0.028
        )
    # Bark vertical furrows (op='sub')
    for i in range(8):
        a = i * math.pi / 4.0 + 0.15
        s.tube(
            [(0.285 * math.cos(a), 0.15, 0.285 * math.sin(a)),
             (0.265 * math.cos(a), 0.42, 0.265 * math.sin(a))],
            [0.028, 0.026],
            m='wood_dark', k=0.012, op='sub'
        )
    # Sawed flat top face at y=0.50
    s.box((0.0, 0.54, 0.0), (0.40, 0.04, 0.40), r=0.02, m='wood', k=0.01, op='sub')
    s.ell((0.0, 0.478, 0.0), (0.242, 0.025, 0.242), m='wood_light', k=0.01, e=2.2)

    s.rough(0.022, 4.2, 89)

    # Growth rings painted onto sawed top face
    s.ell((0.0, 0.498, 0.0), (0.185, 0.025, 0.185), m='wood', k=0.008, op='paint')
    s.ell((0.0, 0.498, 0.0), (0.125, 0.025, 0.125), m='wood_light', k=0.008, op='paint')
    s.ell((0.0, 0.498, 0.0), (0.068, 0.025, 0.068), m='wood_dark', k=0.008, op='paint')
    # Small moss dab on root shoulder
    s.ell((0.28, 0.14, 0.14), (0.11, 0.055, 0.095), m='moss', k=0.015, op='paint')


def root(s):
    # Exposed twisting root ~1.60 long
    s.tube(
        [
            (-0.78, 0.025, 0.14),
            (-0.48, 0.185, -0.04),
            (-0.14, 0.285, -0.14),
            (0.20, 0.195, 0.08),
            (0.50, 0.145, 0.16),
            (0.78, 0.025, -0.06),
        ],
        [0.055, 0.088, 0.105, 0.086, 0.068, 0.044],
        m='wood_dark', k=0.032
    )
    # Branching secondary root tendril
    s.tube(
        [
            (-0.12, 0.24, -0.08),
            (0.02, 0.14, 0.14),
            (0.12, 0.06, 0.30),
            (0.18, 0.025, 0.38),
        ],
        [0.072, 0.058, 0.044, 0.034],
        m='wood_dark', k=0.024
    )
    # Bark ridge groove along upper crest
    s.tube(
        [(-0.38, 0.26, -0.08), (-0.12, 0.36, -0.14), (0.14, 0.28, 0.04)],
        [0.028, 0.030, 0.026],
        m='wood_dark', k=0.012, op='sub'
    )

    s.rough(0.028, 3.8, 97)

    # Moss painted along top arch
    s.ell((-0.16, 0.34, -0.12), (0.24, 0.075, 0.14), m='moss', k=0.02, op='paint')
    s.ell((0.36, 0.20, 0.14), (0.18, 0.065, 0.11), m='moss', k=0.02, op='paint')


PROPS = {
    'lamp':       (lamp,       (-0.70, -0.05, -0.70), (0.70, 3.05, 0.70)),
    'bench':      (bench,      (-1.05, -0.05, -0.45), (1.05, 1.30, 0.45)),
    'bench_wood': (bench_wood, (-1.05, -0.05, -0.45), (1.05, 1.30, 0.45)),
    'bin':        (bin,        (-0.60, -0.05, -0.36), (0.60, 1.20, 0.36)),
    'sign':       (sign,       (-1.05, -0.05, -0.48), (1.05, 2.75, 0.48)),
    'planter':    (planter,    (-0.82, -0.05, -0.82), (0.82, 1.05, 0.82)),
    'pot':        (pot,        (-0.58, -0.05, -0.58), (0.58, 1.30, 0.58)),
    'fence':      (fence,      (-1.05, -0.05, -0.22), (1.05, 1.10, 0.22)),
    'board':      (board,      (-1.15, -0.05, -0.44), (1.15, 2.35, 0.44)),
    'bikerack':   (bikerack,   (-1.25, -0.05, -0.40), (1.25, 0.85, 0.40)),
    'bollard':    (bollard,    (-0.25, -0.05, -0.25), (0.25, 0.80, 0.25)),
    'hedge':      (hedge,      (-1.05, -0.05, -0.36), (1.05, 0.80, 0.36)),
    'techcrate':  (techcrate,  (-0.48, -0.05, -0.48), (0.48, 0.85, 0.48)),
    'rock0':      (rock0,      (-1.20, -0.05, -1.00), (1.20, 1.58, 1.00)),
    'rock1':      (rock1,      (-1.05, -0.05, -0.80), (1.12, 1.24, 0.92)),
    'rock2':      (rock2,      (-0.90, -0.05, -0.72), (0.90, 0.50, 0.72)),
    'rock3':      (rock3,      (-0.64, -0.05, -0.54), (0.64, 1.78, 0.54)),
    'cliff':      (cliff,      (-2.38, -0.05, -1.10), (2.38, 3.32, 1.10)),
    'pebbles':    (pebbles,    (-0.55, -0.05, -0.55), (0.55, 0.25, 0.55)),
    'mushroom':   (mushroom,   (-0.40, -0.05, -0.34), (0.40, 0.48, 0.36)),
    'shell':      (shell,      (-0.24, -0.05, -0.22), (0.24, 0.20, 0.24)),
    'conch':      (conch,      (-0.24, -0.05, -0.24), (0.24, 0.24, 0.24)),
    'starfish':   (starfish,   (-0.28, -0.05, -0.28), (0.28, 0.14, 0.28)),
    'twig':       (twig,       (-0.52, -0.05, -0.35), (0.52, 0.28, 0.35)),
    'stump':      (stump,      (-0.58, -0.05, -0.58), (0.58, 0.56, 0.58)),
    'root':       (root,       (-0.88, -0.05, -0.46), (0.88, 0.42, 0.48)),
}
