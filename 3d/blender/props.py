# 共用小道具：陶罐、籃子、梯子、遮陽棚、火盆…
from lib import *

def jar(loc, h=.8, r=.3, mat='clay', handles=True, band=None, seg=16, rot=(0, 0, 0), fill=None):
    p = [(r * .34, 0), (r * .62, h * .08), (r * .95, h * .34), (r, h * .5), (r * .86, h * .68), (r * .46, h * .83), (r * .40, h * .90), (r * .54, h * .97), (r * .53, h), (r * .40, h * .985), (r * .34, h * .9)]
    with Group() as g:
        lathe(p, seg, mat, cap=True)
        if band:
            for z, w in ((.42, .05), (.56, .035)):
                q = np.interp([z - w, z, z + w], [a[1] / h for a in p[:8]], [a[0] for a in p[:8]]); lathe([(q[0] * 1.012, h * (z - w)), (q[1] * 1.03, h * z), (q[2] * 1.012, h * (z + w))], seg, band, cap=False)
        if handles:
            for s in (-1, 1): loft(curve([(s * r * .42, 0, h * .86), (s * r * .95, 0, h * .86), (s * r * .86, 0, h * .66)], 6), r * .085, 6, mat)
        if fill: ball((r * .42, r * .42, r * .18), (0, 0, h * .95), fill, u=10, v=6)
    return move(g.objs, loc, rot)

def basket(loc, r=.3, h=.3, fill='date', part='body'):
    lathe([(r * .7, 0), (r * .9, h * .4), (r, h * .85), (r * 1.06, h), (r * .93, h * 1.0), (r * .85, h * .7)], 16, 'wicker', loc, part=part)
    if fill:
        for i in range(12):
            a = i * 2.4; q = r * .62 * math.sqrt(i / 12); ball(r * .27, (loc[0] + q * math.cos(a), loc[1] + q * math.sin(a), loc[2] + h * .84 + r * .18 * (1 - q / r)), fill, u=8, v=6, part=part)

def ladder(a, b, w=.5, n=8):
    a, b = Vector(a), Vector(b); side = Vector((0, 0, 1)).cross(b - a).normalized() * w / 2
    for s in (-1, 1): rod(a + side * s, b + side * s, .045, 'pale_z', 7)
    for i in range(n): p = a.lerp(b, (i + .7) / n); rod(p - side * 1.18, p + side * 1.18, .032, 'pale_z', 6)

def awning(x0, x1, y0, y1, z0, h, mat, sag=.22, tilt=.25, fringe='gold', bump_y=0):
    for x in (x0, x1):
        for y, dz in ((y0, -tilt), (y1, 0)): rod((x, y, z0), (x, y, z0 + h + dz + .12), .05, 'wood_z', 8); ball(.075, (x, y, z0 + h + dz + .16), 'gold', u=10, v=7)
    def f(u, v):
        x = x0 + (x1 - x0) * (u * 1.10 - .05); y = y0 + (y1 - y0) * (v * 1.06 - .03)
        return (x, y, z0 + h - tilt * (1 - v) - sag * 4 * u * (1 - u) * (.5 + 2 * v * (1 - v)) + .02 * math.sin(u * 40))
    sheet(f, 22, 8, mat, th=.03)
    def front(u, v): p = f(u, 0); return (p[0], p[1] - .02 - .05 * v * math.sin(u * 34), p[2] - v * (.26 + .05 * abs(math.sin(u * 22))))
    sheet(front, 44, 2, mat, th=.02)
    for i in range(23):
        p = front(i / 22, 1); ball((.022, .022, .05), (p[0], p[1], p[2] - .03), fringe, u=6, v=5)

def cushion(loc, s, mat, rot=(0, 0, 0)):
    def sh(c): k = 1 - .16 * ((c.x / s[0]) ** 2 + (c.y / s[1]) ** 2); return (math.copysign(abs(c.x / s[0]) ** .5, c.x) * s[0], math.copysign(abs(c.y / s[1]) ** .5, c.y) * s[1], c.z * k)
    ball(s, loc, mat, u=16, v=8, rot=rot, shape=sh)

def goblet(loc, s=1, mat='gold', part='body'):
    lathe([(.07 * s, 0), (.02 * s, .03 * s), (.018 * s, .1 * s), (.07 * s, .15 * s), (.08 * s, .24 * s), (.068 * s, .24 * s), (.05 * s, .16 * s)], 10, mat, loc, part=part)

def brazier(loc, s=1, name=None):
    x, y, z = loc
    for i in range(3):
        a = TAU * i / 3 + .5; loft(curve([(x + .34 * s * math.cos(a), y + .34 * s * math.sin(a), z), (x + .16 * s * math.cos(a), y + .16 * s * math.sin(a), z + .4 * s), (x + .30 * s * math.cos(a), y + .30 * s * math.sin(a), z + .86 * s)], 7), .03 * s, 6, 'bronze')
    lathe([(.1 * s, .72 * s), (.32 * s, .80 * s), (.42 * s, .98 * s), (.45 * s, 1.0 * s), (.38 * s, .99 * s), (.28 * s, .9 * s)], 16, 'bronze', loc)
    for i in range(7): a = i * 2.4; ball(.1 * s, (x + .17 * s * math.cos(a), y + .17 * s * math.sin(a), z + .95 * s), 'dark', u=6, v=5)
    MARK.setdefault('fire', []).append([x, y, z + 1.0 * s, s])
