# 市集攤位：布棚、水果籃、布匹、陶器
from props import *
reset(42); palette()
cloth('awn', '#d9862b', '#c9771f', stripes=[(-1.30 + i * .5, .24, '#f3e2bf') for i in range(6)], axis='x'); cloth('r1', '#a8323e', '#932a38'); cloth('r2', '#1f5a86', '#2a6d99'); cloth('r3', '#6d2380', '#5a1c6b'); cloth('r4', '#e8dcc0', '#d8c69c')
solid('fig', '#5a2a52', '#7d3f63', .5, sc=9); solid('pome', '#b3242c', '#d2452f', .4, sc=9); solid('melon', '#7da33a', '#a9c25a', .5, sc=9); solid('grain', '#dcb660', '#c89a3c', .95, sc=30, bump=.6)
awning(-1.35, 1.15, -.95, .85, 0, 1.95, 'awn', sag=.14, tilt=.32, fringe='gold')
box((2.45, .85, .1), (-.1, -.25, .72), 'wood_x', bev=.02); [box((.12, .75, .72), (x, -.25, 0), 'wood_z', bev=.02) for x in (-1.15, -.1, .95)]
sheet(lambda u, v: (-1.35 + u * 2.5, -.70 - .015 * math.sin(u * 30), .80 - v * .46), 30, 2, 'r1', th=.015)
for i, (x, f) in enumerate(((-1.0, 'pome'), (-.42, 'fig'), (.16, 'melon'), (.74, 'date'))): basket((x, -.32, .82), .26, .17, f)
for i, m in enumerate(('r2', 'r3', 'r4', 'r1')): loft([(-1.15 + i * .24, .02, .92), (-1.15 + i * .24, .50, .92)], .10, 9, m)
[lathe([(.26, 0), (.33, .2), (.30, .38), (.34, .46), (.26, .42)], 12, 'r4', (x, -1.15, 0)) and ball((.26, .26, .10), (x, -1.15, .42), m, u=10, v=6) for x, m in ((-.95, 'grain'), (-.25, 'pome'))]
jar((.62, -1.15, 0), .72, .26, 'clay'); jar((1.12, -1.0, 0), .55, .21, 'clay_pale'); jar((1.45, -.5, 0), .85, .29, 'clay_dark')
sheet(lambda u, v: (-1.5 + u * 1.5, -2.0 + v * .75, .03 + .01 * math.sin(u * 14 + v * 8)), 6, 5, 'r2', th=.025); goblet((-1.2, -1.7, .05), 1.3); goblet((-.9, -1.55, .05), 1.3); lathe([(.02, 0), (.17, .03), (.20, .10), (.17, .09)], 12, 'gold', (-.45, -1.65, .05)); jar((-.2, -1.75, .05), .4, .13, 'gold')
dye('awn'); finish('stall', 1024, lod=.5)
