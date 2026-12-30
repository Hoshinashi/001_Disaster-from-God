# 四種居民。用法：python people.py rich_man q｜rich_woman r｜commoner q｜righteous r
import sys
from human import *
who, prop = sys.argv[1], sys.argv[2]; P = Q if prop == 'q' else REAL; reset(3); palette(); A = lambda q, r: q if P is Q else r
hz = lambda t: P['hip'][0] * t                        # 依身高比例換算高度
if who == 'rich_man':          # 富商：鬈鬍、金頭環、流蘇披巾、舉著金杯
    p = Person(P); hair_mat('hair', '#150c07', '#4a2e18', 'curl', P)
    z = lambda t: .10 + (P['zs'] - .10) * t
    cloth('robe', '#efe0bd', '#e2cfa2', stripes=[(z(.05), .030, '#a5262c'), (z(.09), .012, '#1f4f86'), (z(.33), .012, '#1f4f86'), (z(.36), .02, '#a5262c')], pat=[(z(.12), z(.30), 18, '#a5262c', '#e9c46a')], cyl=True)
    cloth('shawl', '#5f2275', '#4d1a62', fuzz=.6); cloth('sash', '#b3262f', '#9c1f29', stripes=[(P['waist'][0] - .24, .03, '#f0b93c')])
    p.robe('robe', .085, A(.315, .275), .075, 9); p.belt('gold', .05); p.sash('sash', -.06, A(.26, .40)); p.shawl('shawl', A(.735, 1.19), A(.150, .150), A(.17, .20), 1.25, 'gold')
    p.legs(gold=True); p.arm(1, 'robe', .42, 'rest', 3, cuff='gold'); p.arm(-1, 'robe', .42, 'raise', 3, cuff='gold')
    h, d, part = p.hand[-1]; goblet((h.x, h.y, h.z - .03), A(.72, .60), part=part)
    p.head('#1d120b'); p.cap('hair', lambda a: 1.02 + .62 * min(1, (a / 1.5)) ** 1.4 + (.42 if a > 1.9 else .42 * max(0, (a - 1.5) / .4)), 1.10, .012, 22, .03, lump=.10); p.beard('hair', A(.42, 1.0), 1.72, 1.90, .12)
    p.band(1.16, 1.145, p.R * .055, 'gold', tilt=-.06); 
    for i in range(5): ball((p.R * .085, p.R * .04, p.R * .085), p.hp((i - 2) * .30, 1.16 - .06 * math.cos((i - 2) * .30), 1.20), 'gold' if i != 2 else 'carnelian', 'head', 12, 8, (0, 0, (i - 2) * .3))
    for sx in (-1, 1): torus(p.R * .13, p.R * .028, p.hp(sx * 1.62, 1.98, 1.05), (math.pi / 2, 0, 0), 'gold', 'head', 18, 6)
    p.chain(A(.10, .13), 0); p.chain(A(.17, .22), A(.035, .030))
elif who == 'rich_woman':      # 貴婦：金冠、串珠項圈、長髮辮、三角紋飾裙
    p = Person(P, '#d9a577', '#c98f62'); hair_mat('hair', '#160c08', '#3d2415', 'strand', P)
    z = lambda t: .06 + (P['waist'][0] - .06) * t
    cloth('dress', '#a51f33', '#8d1a2b', stripes=[(z(.04), .035, '#f0b93c'), (z(.30), .016, '#f0b93c'), (z(.35), .010, '#f7e3b0'), (z(.62), .012, '#f0b93c')], pat=[(z(.09), z(.27), 20, '#1f5a86', '#f0d9a0'), (z(.66), z(.76), 26, '#f0b93c', '#a51f33')], cyl=True)
    cloth('veil', '#e79a2f', '#d4841f', stripes=[(P['zs'] - .3, .02, '#fff0c0')])
    p.robe('dress', .05, A(.330, .285), .085, 11, collar=1.15); p.belt('gold', .065, 'gold'); p.sash('veil', .10, A(.34, .52), .07); p.shawl('veil', A(.76, 1.23), A(.125, .125), A(.10, .12), 1.2, None)
    p.legs(gold=True); p.arm(1, None, 0, 'rest', 4); p.arm(-1, None, 0, 'raise', 4)
    h, d, part = p.hand[-1]; fan = Vector((h.x, h.y - .01, h.z)); rod(fan + Vector((0, 0, -.08)), fan + Vector((0, 0, .10)), .010, 'gold', 6, part)
    for i in range(9):                                 # 羽扇
        a = (i - 4) * .30; o = Vector((math.sin(a), -.05, math.cos(a))); q = fan + Vector((0, 0, .09)); L = A(.23, .22); w = Vector((math.cos(a), 0, -math.sin(a)))
        loft([q, q + o * L * .5, q + o * L * .85, q + o * L], [(.008, .006), (.030, .008), (.034, .008), (.006, .004)], 8, 'veil' if i % 2 else 'dress', part); ball((.013, .008, .013), q + o * L * .84 + Vector((0, -.012, 0)), 'lapis', part, 8, 6)
    p.head('#1a0f0a', lash=True)
    p.cap('hair', lambda a: .98 + .75 * min(1, a / 1.35) ** 1.5 + .5 * max(0, min(1, (a - 1.4) / .5)), 1.105, .016, 30, .03)
    R = p.R
    for i in range(11):                                # 背後長髮
        a = math.pi + (i - 5) * .235; s0 = p.hp(a, 1.55, 1.06); b = p.surf(a, P['chest'][0] + .02, 1.0, .055); e = p.surf(a, P['waist'][0] - .02 + .03 * abs(i - 5) / 5, 1.0, .06)
        loft(curve([s0, p.hp(a, 2.2, 1.10), b, e], 12), [(R * .17 * q, R * .13 * q) for q in (.8, 1, 1.05, 1.08, 1.05, 1.0, .98, .98, .95, .85, .6, .15)], 8, 'hair', 'head')
    for sx in (-1, 1):                                 # 前側髮辮與金珠
        st = p.hp(sx * 1.22, 1.75, 1.08); en = p.surf(sx * .62, P['waist'][0] + .06, 1.0, .045); c = curve([st, p.hp(sx * 1.10, 2.35, 1.16), p.surf(sx * .72, P['chest'][0] + .03, 1.0, .05), en], 15)
        for i, q in enumerate(c): ball(R * .105 * (1.05 - .3 * i / 14) if i % 5 != 4 else R * .085, q, 'hair' if i % 5 != 4 else 'gold', 'head', 8, 7)
        torus(R * .19, R * .030, p.hp(sx * 1.45, 2.10, 1.12), (math.pi / 2, 0, sx * .5), 'gold', 'head', 22, 6)
    p.band(1.10, 1.155, R * .050, 'gold', tilt=-.10); p.band(1.00, 1.15, R * .022, 'gold', tilt=-.10)
    for i in range(9): a = (i - 4) * .21; L = R * (.34 - .05 * abs(i - 4)); q = p.hp(a, 1.02 - .1 * math.cos(a), 1.17); loft([q, q + Vector((0, 0, L * .6)), q + Vector((0, 0, L))], [(R * .055, R * .025), (R * .075, R * .025), (R * .01, R * .01)], 8, 'gold', 'head'); ball(R * .038, q + Vector((0, -R * .03, L * .45)), 'lapis' if i % 2 else 'carnelian', 'head', 7, 5)
    p.collar(5)
elif who == 'commoner':        # 平民：短麻衣、頭巾、抱著一籃椰棗
    p = Person(P, '#b97a4a', '#a4683b'); hair_mat('hair', '#150c07', '#432a17', 'curl', P)
    hem = A(.27, .50); cloth('tunic', '#b98a52', '#a27440', stripes=[(hem + .03, .02, '#6e3f22'), (hem + .065, .010, '#6e3f22')], fuzz=1.2); cloth('wrap', '#d9c49a', '#c4ab7c', fuzz=1.1); cloth('rope', '#6e4b2a', '#8b6338')
    p.robe('tunic', hem, A(.275, .215), .06, 8); p.belt('rope', .035, None); p.sash('rope', -.05, .14, .03, 'rope'); p.legs()
    p.arm(1, 'tunic', .36, 'carry', 0, part='body'); p.arm(-1, 'tunic', .36, 'carry', 0, part='body')
    basket((0, A(-.345, -.29), P['ze'] - A(.13, .14)), A(.165, .15), A(.17, .16))
    p.head('#1d120b'); p.cap('hair', lambda a: 1.02 + .75 * min(1, a / 1.4) ** 1.3 + .42 * max(0, min(1, (a - 1.5) / .4)), 1.055, .01, 22, .02, lump=.08); p.beard('hair', .16, 1.70, 1.98, .06)
    p.cap('wrap', lambda a: 1.0 + .28 * min(1, a / 2), 1.13, .012, 9, .03, lump=.05)
    for j, (pl, kk) in enumerate(((1.06, 1.15), (.92, 1.16))): p.band(pl, kk, p.R * .115, 'wrap', tilt=-.13 + .07 * j)
    b = p.hp(math.pi, 1.2, 1.18); [loft(curve([b, b + Vector((sx * .05, .05, -p.R * .5)), b + Vector((sx * .07, .02, -p.R * 1.35))], 6), [(p.R * q, p.R * .05) for q in (.10, .16, .18, .19, .20, .16)], 8, 'wrap', 'head') for sx in (-1, 1)]
elif who == 'jar_woman':       # 頂水婦女：素色長衣、頭巾、頭頂水罐
    p = Person(P, '#c48a5a', '#ae7546'); hair_mat('hair', '#160c08', '#3d2415', 'strand', P)
    cloth('dress', '#c99a5e', '#b7884c', stripes=[(.12, .03, '#7a3f22'), (.20, .012, '#efe0bd')], fuzz=1.); cloth('veil', '#e9dcbc', '#d6c59c', fuzz=1.); cloth('rope', '#6e4b2a', '#8b6338')
    p.robe('dress', .05, .30, .08, 10); p.belt('rope', .04, None); p.legs(); p.arm(1, 'dress', .50, 'up', 1, flare=1.5, part='body'); p.arm(-1, 'dress', .50, 'rest', 1, flare=1.5)
    p.head('#160c08', lash=True); p.cap('hair', lambda a: .98 + .6 * min(1, a / 1.35) ** 1.5, 1.07, .016, 30, .03)
    p.cap('veil', lambda a: .86 + .60 * min(1, a / 1.1) ** 1.6 + .6 * max(0, min(1, (a - 1.0) / .6)), 1.14, .010, 13, .03, lump=.03)
    def drape(u, v): az = 1.15 + u * (TAU - 2.3); a = p.hp(az, 1.7, 1.15); e = p.surf(az, P['zs'] - .22, 1.08, .04); q = a.lerp(e, v); return q + (q - Vector((0, 0, q.z))).normalized() * .014 * math.sin(az * 15) * v
    sheet(drape, 36, 8, 'veil', 'head', .014)
    top = P['zc'] + P['R'] * 1.06; torus(.115, .035, (0, 0, top), mat='veil', part='body', seg=18, s2=7)
    for o in jar((0, 0, top), .42, .165, 'clay'): pass
else:                          # 義人：白麻長袍、頭巾、牧杖
    p = Person(P, '#cf9a6c', '#bd8656'); hair_mat('hair', '#9d9282', '#f0eadf', 'curl', P); cloth('robe', '#fffaf0', '#f1e8d6', fuzz=.9); cloth('mantle', '#f6eedd', '#e6dac0', fuzz=1.0, stripes=[(P['zs'] - .34, .014, '#c9a45a')]); cloth('rope', '#a88452', '#8f6c3e')
    p.robe('robe', .075, A(.315, .270), .085, 10); p.belt('rope', .035, None); p.sash('rope', .05, .22, .03, 'rope'); p.shawl('mantle', A(.755, 1.22), A(.13, .135), A(.16, .20), -1.25, None); p.legs()
    p.arm(1, 'robe', .80, 'rest', 0, flare=1.7); p.arm(-1, 'robe', .72, 'staff', 0, flare=1.6)
    h, d, part = p.hand[-1]; T = P['zc'] + p.R * .9; loft(curve([(h.x - .01, h.y, .02), (h.x, h.y, h.z), (h.x - .015, h.y - .01, T), (h.x - .02, h.y - .055, T + .10), (h.x - .02, h.y - .12, T + .07), (h.x - .02, h.y - .125, T)], 18), [.017] * 8 + [.018] * 8 + [.016, .012], 8, 'pale_z', part)
    p.head('#b5aa98'); p.beard('hair', A(.50, 1.15), 1.72, 1.92, .12); p.cap('hair', lambda a: .95 + .62 * min(1, a / 1.4) ** 1.4, 1.05, .01, 22, .02)
    p.cap('mantle', lambda a: .84 + .60 * min(1, a / 1.1) ** 1.6 + .42 * max(0, min(1, (a - 1.0) / .6)), 1.17, .010, 13, .03, lump=.03)
    def drape(u, v):                                   # 頭巾垂到肩上
        az = .98 + u * (TAU - 1.96); a = p.hp(az, 1.40, 1.175); m = p.hp(az, 2.25, 1.22); e = p.surf(az, P['zs'] - A(.10, .16), 1.06, .035) if True else 0
        t = v * 2; q = a.lerp(m, t) if t < 1 else m.lerp(e, t - 1); return q + (q - Vector((0, 0, q.z))).normalized() * .014 * math.sin(az * 15) * v
    sheet(drape, 44, 10, 'mantle', 'head', .014)
    MARK['halo'] = [[0, 0, P['zc'], p.R]]
dye(*[m for m in dict(rich_man=('shawl', 'sash'), rich_woman=('dress',), commoner=('tunic',), jar_woman=('dress',), righteous=()).get(who, ())])
p.turn(); finish(f'{who}_{prop}' if not GAME else who, 1024 if prop == 'q' else 768, ao_dist=.5, ao=.85, ground=False, flat=62, lod=.17)
