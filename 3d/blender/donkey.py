# 騎驢：驢背上坐著一位平民，鞍袋可換色
from animals import *
from human import *
reset(31); palette(); P = Q; p = Person(P, '#b97a4a', '#a4683b'); PARTS[:] = ['body']; PIVOT.clear(); PIVOT['body'] = (0, 0, 0)
for q in ('armL', 'armR', 'legL', 'legR', 'head'): PARTS.append(q); PIVOT[q] = (0, 0, 0)
hair_mat('hair', '#150c07', '#432a17', 'curl', P); solid('coat', '#9a8c7c', '#84766a', .8, sc=2.5, bump=.2); solid('mane', '#4a3d34', '#5d4e42', .85, sc=9); solid('leather2', '#6b3f1f', '#83522b', .7)
cloth('tunic', '#b98a52', '#a27440', fuzz=1.2); cloth('wrap', '#e6d5ae', '#cfb888', fuzz=1.1); cloth('rug', '#a8323e', '#932a38', stripes=[(.62, .03, '#f0d9a0'), (.70, .015, '#1f4f86')])
with Group() as g:
    p.robe('tunic', .36, .33, .05, 8); p.arm(1, 'tunic', .4, 'rein', 0); p.arm(-1, 'tunic', .4, 'rein', 0); p.head('#1d120b'); p.cap('hair', lambda a: 1.02 + .75 * min(1, a / 1.4) ** 1.3 + .42 * max(0, min(1, (a - 1.5) / .4)), 1.055, .01, 22, .02, lump=.08); p.beard('hair', .16, 1.70, 1.98, .06)
    p.cap('wrap', lambda a: 1.0 + .28 * min(1, a / 2), 1.13, .012, 9, .03, lump=.05); [p.band(pl, kk, p.R * .115, 'wrap', tilt=-.13 + .07 * j) for j, (pl, kk) in enumerate(((1.06, 1.15), (.92, 1.16)))]
    for s in (-1, 1): loft(curve([(s * .16, -.02, .46), (s * .33, -.10, .30), (s * .36, -.06, .02)], 7), [.10, .10, .09, .085, .07, .06, .05], 9, 'skin'); ball((.055, .12, .05), (s * .36, -.11, -.02), 'leather2')
move(flatten(g.objs), rot=(0, 0, math.pi / 2)); move(g.objs, (-.12, 0, .72))
quad('donkey', 'coat', gait=.14, mane='mane', tris=1800)
def bl(u, v): x = -.50 + u * .72; t = -.55 + v * (math.pi + 1.1); return (x, .305 * math.cos(t), .86 + .335 * math.sin(t) - .08 * max(0, -math.sin(t)))
sheet(bl, 7, 18, 'rug', th=.02)
for s in (-1, 1): ball((.20, .10, .20), (-.45, s * .36, .72), 'rug', u=12, v=8); ball((.045, .03, .045), (-.45, s * .47, .74), 'gold', u=8, v=6)
for y in (-1, 1): loft(curve([(.90, y * .115, 1.47), (1.06, y * .12, 1.36), (1.22, y * .10, 1.24)], 6), .013, 5, 'leather2'); loft(curve([(1.24, y * .10, 1.22), (.75, y * .22, 1.22), (.20, y * .17, 1.36)], 8), .011, 5, 'leather2')
dye('rug', 'tunic'); finish('donkey', 1024, ao_dist=.6)
