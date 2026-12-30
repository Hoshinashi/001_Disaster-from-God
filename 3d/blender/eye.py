# 忌邪之眼：金框巨眼、可轉動的眼球、旋轉的光芒羽刃。面向 -y
from props import *
reset(45); palette(); PARTS += ['ball', 'rays']; PIVOT['ball'] = (0, 0, 0); PIVOT['rays'] = (0, 0, 0)
m = M('eyeM'); x, y, z = m.xyz(); r = m.f('SQRT', m.f('ADD', m.f('POWER', x, 2.), m.f('POWER', z, 2.))); front = m.smooth(y, .05, -.05); a = m.f('ARCTAN2', z, x)
fib = m.noise(9, 3, .6, m.vec(m.f('MULTIPLY', a, 2.6), m.f('MULTIPLY', r, .8), 0.)); iris = m.mix(m.smooth(r, .22, .62), m.mix(m.smooth(fib, .35, .65), '#ffd34a', '#ff8a12'), m.mix(m.smooth(fib, .35, .65), '#c25a08', '#7a2a04'))
vein = m.smooth(m.f('ABSOLUTE', m.f('SUBTRACT', m.noise(3.2, 4, .6), .5)), .0, .018, 1., 0.); w = m.mix(m.f('MULTIPLY', vein, m.smooth(r, .7, 1.05)), m.mix(m.smooth(r, .6, 1.1), '#fffdf4', '#f0c9a8'), '#d2553a')
c = m.mix(m.smooth(r, .64, .62), w, iris); c = m.mix(m.smooth(r, .67, .60) if False else m.f('MULTIPLY', m.smooth(r, .57, .61), m.smooth(r, .68, .64)), c, '#3a1204'); slit = m.f('ADD', m.f('POWER', m.f('DIVIDE', x, .155), 2.), m.f('POWER', m.f('DIVIDE', z, .44), 2.)); c = m.mix(m.smooth(slit, 1.05, .95), c, '#120402')
c = m.mix(front, '#f6e6cf', c); m.done(c, .14)
ball(1.06, (0, 0, 0), 'eyeM', 'ball', 32, 22)
ew = lambda t: (1.95 * t, 1.06 * (1 - abs(t) ** 2.1) ** .85)               # 杏眼輪廓
def lid(sg):
    def f(u, v):
        t = u * 2 - 1; X, Z = ew(t); k = v; yy = -math.sqrt(max(.0, 1.16 ** 2 - min(1.15, abs(X)) ** 2 * .55 - (Z * .9) ** 2)) ; return (X * (1 + .12 * k), yy * (1 - k * .55) - .10 * (1 - k), sg * (Z * (1 - .04 * (1 - k)) + .40 * k * (1 - .5 * abs(t) ** 3)))
    sheet(f, 34, 5, 'gold', th=.05)
    for i in range(1, 12): t = i / 6 - 1; p = Vector(f(i / 12, .5)); ball((.10, .05, .10), p + Vector((0, -.03, 0)), 'lap' if i % 2 else 'gold', u=8, v=6)
solid('lap', '#1d4fa0', '#2c66bd', .3); lid(1); lid(-1)
for s in (-1, 1): loft(curve([(s * 1.75, -.35, 0), (s * 2.25, -.2, .0), (s * 2.75, -.05, .22)], 7), [.12, .13, .12, .10, .07, .04, .01], 8, 'gold')
for i in range(16):
    a = i * TAU / 16; L = 1.15 if i % 2 == 0 else .72; d = Vector((math.cos(a), 0, math.sin(a))); b = d * 2.35 + Vector((0, .30, 0)); loft([b - d * .25, b + d * L * .35, b + d * L * .8, b + d * L], [(.05, .03), (.17, .04), (.10, .03), (.008, .006)], 8, 'gold', 'rays'); ball(.075, b - d * .16 + Vector((0, -.06, 0)), 'lap', 'rays', 8, 6)
torus(2.2, .055, (0, .30, 0), (math.pi / 2, 0, 0), 'gold', 'rays', 48, 7); torus(2.42, .028, (0, .30, 0), (math.pi / 2, 0, 0), 'gold', 'rays', 48, 5)
finish('eye', 1024, ao_dist=.5, ao=.5, ground=False, flat=60)
