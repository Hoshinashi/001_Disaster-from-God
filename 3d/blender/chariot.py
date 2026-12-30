# 貴族黃金馬車：雙白馬、紅色華蓋、金輪；輪子與馬腿可動
from animals import *
reset(9); palette()
solid('white', '#ffffff', rough=.3); solid('eyeball', '#150c08', rough=.12); solid('coat', '#f6f1e6', '#ded3c0', .55, sc=2.2); solid('maneW', '#fffaf0', '#d9c8a6', .7, sc=12, bump=.5); solid('leather', '#7a1f22', '#93292b', .55); solid('lapis', '#1d4fa0', '#2c66bd', .35); solid('carnelian', '#b8321c', '#d2512e', .3); solid('plume', '#c0202e', '#e0393a', .7, sc=9)
cloth('canopy', '#a51f2e', '#8f1926', stripes=[(3.33, .05, '#f0b93c')]); m = M('canopyTop'); x, y, z = m.xyz(); u = m.f('DIVIDE', m.f('SUBTRACT', x, -1.75), 1.39); v = m.f('DIVIDE', y, .915); d = m.f('MAXIMUM', m.f('ABSOLUTE', u), m.f('ABSOLUTE', v))   # 金線刺繡
an = m.f('ARCTAN2', m.f('MULTIPLY', v, .915), m.f('MULTIPLY', u, 1.39)); rr = m.f('SQRT', m.f('ADD', m.f('POWER', m.f('MULTIPLY', u, 1.39), 2.), m.f('POWER', m.f('MULTIPLY', v, .915), 2.)))
st = m.f('DIVIDE', rr, m.f('ADD', .52, m.f('MULTIPLY', m.f('COSINE', m.f('MULTIPLY', an, 8.)), .16))); near = lambda t, c, w: m.smooth(m.f('ABSOLUTE', m.f('SUBTRACT', t, c)), w, w + .006, 1., 0.)
g = near(d, .88, .016); g = m.f('MAXIMUM', g, near(d, .77, .009)); g = m.f('MAXIMUM', g, near(st, 1., .045)); g = m.f('MAXIMUM', g, near(st, .62, .04)); g = m.f('MAXIMUM', g, m.smooth(rr, .15, .16, 1., 0.))
zz = m.f('MULTIPLY', m.f('ABSOLUTE', m.f('SUBTRACT', m.f('FRACT', m.f('MULTIPLY', m.f('ADD', x, y), 6.)), .5)), 2.); g = m.f('MAXIMUM', g, m.f('MULTIPLY', near(d, .825, .034), m.f('GREATER_THAN', zz, .55)))
m.done(m.mix(g, m.mix(m.smooth(m.noise(4), .3, .7), '#a51f2e', '#8f1926'), '#f0b93c'), .8, 0., m.bump(g, .3, .01))
cloth('blanket', '#a51f2e', '#8f1926', stripes=[(.62, .045, '#f0b93c'), (.72, .02, '#1f4f86')], pat=[(.76, .90, 6.5, '#f0b93c', '#1f4f86')]); cloth('cush', '#5f2275', '#4d1a62'); cloth('cush2', '#d99a2b', '#c98722'); cloth('curtain', '#a51f2e', '#8f1926')
X = -1.75; L, W, Z = 2.5, 1.55, .78                       # 車廂中心、長、寬、底高
box((L + .1, W + .06, .14), (X, 0, Z - .12), 'wood_x', bev=.03)
for sy in (-1, 1):                                        # 側板：金板＋寶石＋立體紋
    box((L, .09, .62), (X, sy * W / 2, Z), 'gold', bev=.02); box((L + .06, .13, .08), (X, sy * W / 2, Z + .60), 'gold', bev=.03); box((L + .06, .13, .07), (X, sy * W / 2, Z - .02), 'gold', bev=.03)
    for i in range(6):
        x = X - L / 2 + .24 + i * .404; box((.32, .03, .40), (x, sy * (W / 2 + .045), Z + .11), 'lapis', bev=.012); torus(.105, .020, (x, sy * (W / 2 + .066), Z + .31), (math.pi / 2, 0, 0), 'gold', seg=18, s2=6); ball((.055, .035, .055), (x, sy * (W / 2 + .065), Z + .31), 'carnelian', u=10, v=7)
for sx, h in ((-1, .85), (1, .72)):
    box((.09, W, h), (X + sx * L / 2, 0, Z), 'gold', bev=.02); box((.13, W + .10, .08), (X + sx * L / 2, 0, Z + h - .02), 'gold', bev=.03)
    for i in range(3): y = (i - 1) * .46; box((.03, .36, .40), (X + sx * (L / 2 + .045), y, Z + .12), 'lapis', bev=.012); lathe([(.13, 0), (.10, .025), (.03, .04)], 14, 'gold', (X + sx * (L / 2 + .06), y, Z + .32), (0, sx * math.pi / 2, 0))
# 內部
box((L - .1, W - .1, .16), (X, 0, Z + .02), 'cush', bev=.06, seg=2); box((.42, W - .16, .34), (X - .92, 0, Z + .14), 'cush', bev=.10, seg=3)
cushion((X - .78, .42, Z + .62), (.12, .24, .22), 'cush2', (0, -.3, 0)); cushion((X - .78, -.32, Z + .62), (.12, .26, .22), 'canopy', (0, -.3, 0)); jar((X + .75, -.45, Z + .18), .46, .15, 'gold')
# 華蓋
for sx in (-1, 1):
    for sy in (-1, 1):
        x, y = X + sx * (L / 2 - .05), sy * (W / 2 - .02); lathe([(.05, 0), (.05, .08), (.034, .12), (.034, 1.0), (.055, 1.05), (.034, 1.10), (.034, 1.90), (.06, 1.96), (.04, 2.02)], 10, 'gold', (x, y, Z + .55)); ball(.095, (x + sx * .10, y + sy * .10, 3.50), 'gold', u=14, v=9); lathe([(.04, .07), (.012, .14), (.0, .24)], 8, 'gold', (x + sx * .10, y + sy * .10, 3.50))
hw, hl = W / 2 + .14, L / 2 + .14
def roof(u, v):
    x, y = (u * 2 - 1), (v * 2 - 1); m = max(abs(x), abs(y)); return (X + x * hl, y * hw, 3.40 + .42 * (1 - m ** 1.7) - .05 * math.sin((1 - m) * math.pi) * math.cos(math.atan2(y, x) * 8) * .5)
sheet(roof, 20, 16, 'canopyTop', th=.03); ball(.12, (X, 0, 3.92), 'gold', u=14, v=10); lathe([(.06, .10), (.02, .20), (.055, .27), (.01, .40)], 10, 'gold', (X, 0, 3.90))
for a, b in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))):    # 垂幔與流蘇
    pa, pb = Vector((X + a[0] * hl, a[1] * hw, 3.42)), Vector((X + b[0] * hl, b[1] * hw, 3.42)); nn = (pb - pa).cross(Vector((0, 0, 1))).normalized(); k = 7 if abs(pa.x - pb.x) > 1 else 5
    sheet(lambda u, v: pa.lerp(pb, u) + nn * (.012 * math.sin(u * k * 9)) + Vector((0, 0, -v * (.17 + .11 * abs(math.sin(u * k * math.pi))))), k * 8, 3, 'canopy', th=.018)
    loft([pa, pb], .035, 8, 'gold')
    for i in range(k): q = pa.lerp(pb, (i + .5) / k) + Vector((0, 0, -.29)); ball(.028, q, 'gold', u=8, v=6); loft([q, q + Vector((0, 0, -.05)), q + Vector((0, 0, -.13))], [.012, .026, .034], 7, 'gold')
for sx in (-1, 1):                                        # 綁起的紗簾
    for sy in (-1, 1): x, y = X + sx * (L / 2 - .16), sy * (W / 2 - .05); loft(curve([(x, y, 3.36), (x + sx * .02, y, 2.7), (x + sx * .08, y, 2.05), (x + sx * .05, y, 1.5)], 12), [(q, q * .5) for q in (.17, .16, .15, .13, .11, .085, .06, .075, .10, .12, .13, .12)], 12, 'curtain'); torus(.065, .018, (x + sx * .07, y, 2.22), (0, 0, 0), 'gold', seg=14, s2=6)
# 輪子
RW = .62
for nm, x, y in (('wheelFL', X + .82, 1), ('wheelFR', X + .82, -1), ('wheelBL', X - .82, 1), ('wheelBR', X - .82, -1)):
    PARTS.append(nm); yy = y * (W / 2 + .24); PIVOT[nm] = (x, yy, RW); r = (math.pi / 2, 0, 0)
    torus(RW - .055, .055, (x, yy, RW), r, 'wood_x', nm, 32, 8, (1, 1, 1.25)); torus(RW - .012, .026, (x, yy, RW), r, 'gold', nm, 32, 6, (1, 1, 2.2)); torus(RW - .135, .018, (x, yy, RW), r, 'gold', nm, 28, 6)
    for i in range(8): a = i * TAU / 8; d = Vector((math.cos(a), 0, math.sin(a))); c = Vector((x, yy, RW)); loft([c + d * .10, c + d * .24, c + d * .34, c + d * (RW - .08)], [.030, .036, .024, .032], 8, 'gold', nm)
    lathe([(.0, -.16), (.05, -.15), (.09, -.10), (.13, -.06), (.13, .06), (.09, .10), (.05, .15), (.0, .16)], 14, 'gold', (x, yy, RW), r, part=nm)
for x in (X + .82, X - .82): rod((x, -W / 2 - .2, RW), (x, W / 2 + .2, RW), .055, 'wood_y', 10)
loft(curve([(X + L / 2 - .1, 0, .70), (.1, 0, .82), (1.55, 0, 1.05), (2.55, 0, 1.18)], 12), .055, 10, 'wood_x')
rod((2.42, -.98, 1.60), (2.42, .98, 1.60), .05, 'gold', 10); [ball(.085, (2.42, y, 1.60), 'gold', u=12, v=8) for y in (-.98, .98)]; rod((2.42, 0, 1.15), (2.42, 0, 1.62), .04, 'gold', 8)
# 兩匹白馬與馬具
for n, yy in (('A', .56), ('B', -.56)):
    old = set(PARTS)
    with Group() as g:
        quad('horse', 'coat', gait=.16 if n == 'A' else -.16, mane='maneW', prefix=n, tris=2600)
        for (x, z, a, b), k in ((( .60, 1.24, .235, .36), 1.10), ((.71, 1.39, .195, .31), 1.10)):   # 頸圈
            pts = [Vector((x + .16 * math.sin(t) - .02, a * k * math.cos(t), z + b * k * math.sin(t))) for t in [TAU * i / 24 for i in range(25)]]; loft(pts, .034, 8, 'leather' if k and x < .65 else 'gold', cap=False)
        def bl(u, v):                                   # 馬鞍毯
            x = -.42 + u * .72; t = -.62 + v * (math.pi + 1.24); R = np.interp(x, [-.45, 0, .4], [.355, .345, .355]), np.interp(x, [-.45, 0, .4], [.385, .375, .405]); return (x, R[0] * math.cos(t), 1.05 + R[1] * math.sin(t) - (.10 * max(0, -math.sin(t)) ))
        sheet(bl, 8, 22, 'blanket', th=.02)
        for x in (-.42, .30): loft([Vector(bl((x + .42) / .72, v / 22)) * 1.0 + Vector((0, 0, .004)) for v in range(23)], .018, 6, 'gold')
        pts = [Vector((.02 + .015 * math.sin(t), .325 * math.cos(t), 1.03 + .36 * math.sin(t))) for t in [TAU * i / 24 for i in range(25)]]; loft(pts, .024, 7, 'leather', cap=False)
        for y in (-1, 1):                               # 籠頭
            loft(curve([(1.05, y * .12, 2.02), (1.16, y * .135, 1.92), (1.30, y * .115, 1.80), (1.44, y * .09, 1.67)], 8), .014, 6, 'gold'); ball((.03, .018, .03), (1.13, y * .137, 1.97), 'lapis', u=8, v=6)
        loft([Vector((1.40 + .055 * math.sin(t) * 1.0, .094 * math.cos(t), 1.695 + .098 * math.sin(t))) for t in [TAU * i / 16 for i in range(17)]], .014, 6, 'gold', cap=False)
        loft(curve([(1.10, -.13, 1.99), (1.20, -.07, 2.07), (1.215, 0, 2.085), (1.20, .07, 2.07), (1.10, .13, 1.99)], 9), .016, 6, 'gold'); lathe([(.05, 0), (.03, .05), (.045, .09)], 10, 'gold', (1.06, 0, 2.06))
        for i in range(7): a = (i - 3) * .16; loft(curve([(1.06, 0, 2.12), (1.03 - .04 * abs(i - 3), a * .55, 2.40), (.95 - .03 * abs(i - 3), a * 1.1, 2.60)], 6), [(.025, .015), (.045, .02), (.055, .022), (.05, .02), (.035, .015), (.006, .004)], 7, 'plume')
        for i in range(5): t = -2.2 + i * .33; ball(.030, (.76 + .16 * math.sin(t), .215 * math.cos(t) * 1.06, 1.36 + .34 * math.sin(t)), 'gold', u=8, v=6)
    mv = (1.72, yy, 0); move(g.objs, mv)
    for p in PARTS:
        if p not in old: PIVOT[p] = tuple(Vector(PIVOT[p]) + Vector(mv))
    loft(curve([(3.06, yy * .80, 1.58), (2.4, yy * .72, 1.66), (.9, yy * .62, 1.42), (X + L / 2 - .05, yy * .5, 1.52)], 14), .014, 5, 'leather')
dye('canopyTop', 'canopy', 'curtain', 'blanket')
finish('chariot', 1536, ao_dist=1.2, lod=.35)
