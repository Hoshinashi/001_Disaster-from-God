# 驢拉貨車：實心木輪、車上堆著麻袋、陶罐與乾草
from animals import *
from human import *
reset(32); palette(); P = Q; p = Person(P, '#c08050', '#aa6d3f'); PARTS[:] = ['body']; PIVOT.clear(); PIVOT['body'] = (0, 0, 0)
for q in ('armL', 'armR', 'legL', 'legR', 'head'): PARTS.append(q); PIVOT[q] = (0, 0, 0)
hair_mat('hair', '#150c07', '#432a17', 'curl', P); solid('coat', '#8a7a68', '#75675a', .8, sc=2.5, bump=.2); solid('mane', '#3f342c', '#54463b', .85, sc=9); solid('leather2', '#6b3f1f', '#83522b', .7); solid('sack', '#d8c295', '#bfa673', .95, sc=8, bump=.5); solid('hay', '#d9b24f', '#b98f35', .95, sc=26, bump=1)
cloth('tunic', '#8d5a34', '#774a29', fuzz=1.2); cloth('wrap', '#e6d5ae', '#cfb888', fuzz=1.1); cloth('tarp', '#b2562a', '#9a4722', stripes=[(-2.6 + i * .3, .06, '#efd9a6') for i in range(6)], axis='x')
X = -1.45
with Group() as g:
    p.robe('tunic', .36, .32, .05, 8); p.arm(1, 'tunic', .4, 'rein', 0); p.arm(-1, 'tunic', .4, 'rein', 0); p.head('#1d120b'); p.cap('hair', lambda a: 1.02 + .75 * min(1, a / 1.4) ** 1.3 + .42 * max(0, min(1, (a - 1.5) / .4)), 1.06, .01, 22, .03, lump=.10); p.beard('hair', .22, 1.70, 1.98, .06); p.band(1.12, 1.12, p.R * .07, 'wrap')
    for s in (-1, 1): loft(curve([(s * .10, -.05, .44), (s * .12, -.38, .40), (s * .12, -.44, .08)], 7), [.10, .10, .09, .085, .07, .06, .05], 9, 'skin'); ball((.055, .12, .05), (s * .12, -.49, .05), 'leather2')
move(flatten(g.objs), rot=(0, 0, math.pi / 2)); move(g.objs, (X + 1.10, 0, .78))
for i in range(6): box((2.3, .22, .08), (X, -.62 + i * .25, .80), 'wood_x', bev=.02)
for s in (-1, 1):
    for i in range(6): rod((X - 1.05 + i * .42, s * .70, .82), (X - 1.05 + i * .42, s * .78, 1.42), .035, 'wood_z', 6)
    for z in (1.02, 1.22, 1.42): box((2.35, .05, .11), (X, s * (.72 + (z - 1.02) * .16), z - .05), 'wood_x', bev=.015)
for i in range(6): rod((X - 1.12, -.6 + i * .24, .82), (X - 1.16, -.6 + i * .24, 1.42), .03, 'wood_z', 6)
box((.32, 1.3, .1), (X + 1.02, 0, 1.12), 'wood_y', bev=.03)
for x, y, z, s in ((-.75, .32, .88, .30), (-.70, -.34, .88, .32), (-.15, .36, .88, .29), (-.40, 0, 1.20, .30)): ball((s, s * .82, s * .92), (X + x, y, z + s * .7), 'sack', u=12, v=9, shape=lambda c: tuple(c * (1 + .10 * noise.noise(c * 6)))); lathe([(.07, 0), (.05, .05), (.11, .13)], 9, 'sack', (X + x, y, z + s * 1.5))
jar((X + .32, -.36, .88), .72, .25, 'clay'); jar((X + .42, .22, .88), .55, .20, 'clay_pale'); basket((X - .02, -.12, .88), .22, .2, 'date')
sheet(lambda u, v: (X - 1.12 + u * .75, -.80 + v * 1.6, 1.52 + .34 * math.sin(v * math.pi) ** .7 - .05 * math.cos(u * 9)), 6, 14, 'tarp', th=.02)
RW = .60
for nm, y in (('wheelL', 1), ('wheelR', -1)):
    PARTS.append(nm); yy = y * .98; PIVOT[nm] = (X - .1, yy, RW); r = (math.pi / 2, 0, 0)
    lathe([(.0, -.05), (RW - .03, -.05), (RW, -.02), (RW, .02), (RW - .03, .05), (.0, .05)], 26, 'wood_x', (X - .1, yy, RW), r, part=nm); lathe([(.0, -.15), (.10, -.13), (.13, 0), (.10, .13), (.0, .15)], 12, 'wood_y', (X - .1, yy, RW), r, part=nm)
    for a in (0, 1): d = Vector((math.cos(a * 1.57), 0, math.sin(a * 1.57))); box((RW * 1.7, .13, .10) if not a else (.10, .13, RW * 1.7), (X - .1, yy, RW - (.05 if not a else RW * .85)), 'pale_z', bev=.02, part=nm)
rod((X - .1, -.95, RW), (X - .1, .95, RW), .06, 'wood_y', 8)
with Group() as g: quad('donkey', 'coat', gait=.14, mane='mane', tris=1800)
move(g.objs, (1.25, 0, 0))
for q in list(PIVOT):
    if q.startswith('leg') and len(q) == 5: v = PIVOT[q]; PIVOT[q] = (v[0] + 1.25, v[1], v[2])
for s in (-1, 1): loft(curve([(X + 1.1, s * .55, .85), (.3, s * .42, .90), (1.75, s * .34, .96)], 9), .04, 7, 'wood_x'); loft(curve([(2.48, s * .10, 1.22), (1.6, s * .24, 1.30), (X + 1.42, s * .20, 1.32)], 8), .011, 5, 'leather2')
torus(.27, .05, (1.72, 0, 1.03), (0, 1.35, 0), 'leather2', seg=20, s2=7, sc=(1.1, .8, 1))
dye('tarp', 'tunic'); finish('cart', 1024, ao_dist=.8)
