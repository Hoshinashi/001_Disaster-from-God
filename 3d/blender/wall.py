# 城牆段與城門塔樓
from props import *
reset(43); palette(); cloth('banner', '#6d2380', '#5a1c6b', stripes=[(z, .07, '#f0b93c') for z in (1.75, 1.95, 3.35)])
PARTS += ['gate']; PIVOT['gate'] = (7, 0, 0)
w = walled((6.0, 1.25, 2.3), (0, 0, 0), h_par=.12, th=.2, mat='mud2', batter=.02, amp=.05)
for i in range(5):
    for y in (-.48, .48): box((.72, .26, .46), (-2.4 + i * 1.2, y, 2.36), 'mud', bev=.05)
for i in range(3): box((.55, 1.55, 1.95), (-2.0 + i * 2.0, 0, 0), 'mud', bev=.07, taper=.05)
with Group() as g:
    walled((2.5, 2.5, 3.9), (0, 0, 0), h_par=.45, th=.3, mat='mud', batter=.035, amp=.04)
    for a in range(4):
        for t in (-1, 0, 1): c, s = math.cos(a * math.pi / 2), math.sin(a * math.pi / 2); q = (t * .92, -1.02); box((.5, .3, .42), (q[0] * c - q[1] * s, q[0] * s + q[1] * c, 4.30), 'mud2', (0, 0, a * math.pi / 2), bev=.05)
    for i in range(4): x = -.84 + i * .56; rod((x, -1.0, 3.35), (x, -1.45, 3.33), .07, 'wood_y', 7)
    rod((-.40, -1.36, 3.10), (.40, -1.36, 3.10), .035, 'gold', 7); sheet(lambda u, v: (-.33 + u * .66, -1.36 - .04 * math.sin(u * 8 + v * 3) * v, 3.08 - v * 1.6 * (1 - .16 * abs(u - .5) * 2)), 8, 8, 'banner', th=.02)
    brazier((0, 0, 3.92), .8)
for o in g.objs: o.data.attributes['part'].data.foreach_set('value', [1] * len(o.data.polygons))
move(g.objs, (7, 0, 0)); MARK['fire'] = [[0, 0, 3.92 + .8, .8]]
NIGHT[:] = [(7, 0, 5.2, 150, .2), (7, -2.4, 2.2, 60, .2)]
finish('wall', 1024)
