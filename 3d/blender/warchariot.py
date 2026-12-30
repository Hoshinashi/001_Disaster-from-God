# 雙馬戰車：輕型車廂、四輻車輪、持矛戰士
from animals import *
from human import *
reset(33); palette(); P = Q; p = Person(P, '#b5784a', '#9f663a'); PARTS[:] = ['body']; PIVOT.clear(); PIVOT['body'] = (0, 0, 0)
for q in ('armL', 'armR', 'legL', 'legR', 'head'): PARTS.append(q); PIVOT[q] = (0, 0, 0)
hair_mat('hair', '#150c07', '#432a17', 'curl', P); solid('coat', '#a8683a', '#8b5229', .55, sc=2.2); solid('mane', '#22140c', '#38231a', .7, sc=12, bump=.5); solid('leather2', '#5d2f18', '#7a4022', .6); solid('plume', '#c0202e', '#e0393a', .7, sc=9); solid('hide', '#efe2c4', '#7a4a28', .8, sc=3.4)
cloth('kilt', '#a8323e', '#932a38', stripes=[(.40, .03, '#f0b93c')]); cloth('panel', '#a8323e', '#932a38', pat=[(.80, 1.02, 3.2, '#f0b93c', '#1f4f86')], stripes=[(.76, .03, '#f0b93c'), (1.06, .03, '#f0b93c')]); X = -1.55
with Group() as g:
    p.robe('kilt', .28, .29, .06, 9); p.belt('gold', .06); p.arm(1, None, 0, 'rein', 2); p.arm(-1, None, 0, 'staff', 2); h, d, part = p.hand[-1]; rod((h.x, h.y, -.2), (h.x - .02, h.y, 2.15), .02, 'pale_z', 7); loft([(h.x - .02, h.y, 2.12), (h.x - .02, h.y, 2.28), (h.x - .02, h.y, 2.52)], [(.02, .02), (.06, .018), (.004, .003)], 7, 'bronze')
    p.chain(.12, .035); p.legs(); p.head('#1d120b'); p.beard('hair', .3, 1.70, 1.92, .10)
    p.cap('bronze', lambda a: 1.10 + .42 * min(1, a / 1.5) ** 1.3, 1.10, .0, 9, .03); p.band(1.16, 1.13, p.R * .05, 'gold', tilt=-.1); lathe([(.05, 0), (.025, .06), (.03, .12)], 9, 'gold', (0, 0, P['zc'] + .31)); [loft(curve([(0, 0, P['zc'] + .42), (0, .05 + i * .03, P['zc'] + .62), (0, .16 + i * .07, P['zc'] + .66 - i * .05)], 5), [(.03, .02), (.05, .025), (.05, .025), (.035, .02), (.005, .004)], 6, 'plume') for i in range(3)]
move(flatten(g.objs), rot=(0, 0, math.pi / 2)); move(g.objs, (X - .02, 0, .62))
box((1.15, 1.25, .08), (X, 0, .56), 'wood_x', bev=.03)
def wall(u, v, o=0.): a = -1.9 + u * 3.8; return (X + .02 + (.56 + o) * math.cos(a) ** 1 * (1 if math.cos(a) > 0 else .95), (.62 + o) * math.sin(a), .62 + v * (.60 + .16 * max(0, math.cos(a))))
sheet(wall, 26, 5, 'panel', th=.04); loft([Vector(wall(i / 26, 1)) for i in range(27)], .035, 7, 'gold'); loft([Vector(wall(i / 26, 0)) for i in range(27)], .03, 6, 'wood_x')
for s in (-1, 1): ball((.05, .02, .05), wall(.5 + s * .16, .55, .035), 'gold', u=10, v=6)
RW = .60
for nm, y in (('wheelL', 1), ('wheelR', -1)):
    PARTS.append(nm); yy = y * .86; PIVOT[nm] = (X - .18, yy, RW); c = Vector((X - .18, yy, RW)); r = (math.pi / 2, 0, 0); torus(RW - .05, .045, c, r, 'wood_x', nm, 28, 7); torus(RW - .01, .022, c, r, 'bronze', nm, 28, 5, (1, 1, 1.8)); lathe([(0, -.13), (.07, -.11), (.10, 0), (.07, .11), (0, .13)], 11, 'bronze', c, r, part=nm)
    for i in range(6): a = i * TAU / 6; d = Vector((math.cos(a), 0, math.sin(a))); loft([c + d * .07, c + d * (RW - .07)], .028, 7, 'pale_z', nm)
rod((X - .18, -.85, RW), (X - .18, .85, RW), .05, 'wood_y', 8); loft(curve([(X + .4, 0, .60), (.2, 0, .74), (1.4, 0, 1.02), (2.0, 0, 1.16)], 10), .045, 8, 'wood_x'); rod((1.92, -.90, 1.52), (1.92, .90, 1.52), .045, 'wood_y', 8); rod((1.92, 0, 1.12), (1.92, 0, 1.54), .035, 'bronze', 6)
for n, yy in (('A', .50), ('B', -.50)):
    old = set(PARTS)
    with Group() as g:
        quad('horse', 'coat', gait=.16 if n == 'A' else -.16, mane='mane', prefix=n, tris=1700)
        for (x, z, a, b) in ((.60, 1.24, .235, .36),): loft([Vector((x + .16 * math.sin(t) - .02, a * 1.1 * math.cos(t), z + b * 1.1 * math.sin(t))) for t in [TAU * i / 20 for i in range(21)]], .036, 7, 'leather2', cap=False)
        def bl(u, v): x = -.34 + u * .56; t = -.35 + v * (math.pi + .7); return (x, .352 * math.cos(t), 1.05 + .382 * math.sin(t))
        sheet(bl, 6, 16, 'kilt', th=.02)
        for y in (-1, 1): loft(curve([(1.05, y * .12, 2.02), (1.16, y * .135, 1.92), (1.30, y * .115, 1.80), (1.42, y * .095, 1.69)], 7), .014, 5, 'leather2')
        for i in range(5): a = (i - 2) * .2; loft(curve([(1.06, 0, 2.08), (1.02, a * .5, 2.32), (.94, a, 2.48)], 5), [(.03, .02), (.055, .025), (.06, .025), (.045, .02), (.006, .004)], 6, 'plume')
    mv = (1.22, yy, 0); move(g.objs, mv)
    for q in PARTS:
        if q not in old: PIVOT[q] = tuple(Vector(PIVOT[q]) + Vector(mv))
    loft(curve([(2.55, yy * .8, 1.60), (1.2, yy * .7, 1.50), (X + .42, yy * .25, 1.36)], 9), .012, 5, 'leather2')
dye('kilt', 'panel'); finish('warchariot', 1024, ao_dist=.9)
