# 蜂巢屋：兩座泥砌圓錐屋，牆面有踏腳磚
from props import *
reset(41); palette(); cloth('rug', '#a8323e', '#932a38', stripes=[(.9, .05, '#f0d9a0'), (1.2, .05, '#1f4f86')]); solid('grass', '#6f9a35', '#a9bb52', .8, sc=3)
def hive(x, y, R, H, mat, seed):
    prof = [(R * 1.03, 0), (R, .25)] + [(R * math.cos(min(1, t) * math.pi / 2) ** .80 + .10 * (1 - t), .25 + (H - .25) * t ** .92) for t in np.linspace(.08, 1, 13)] + [(.05, H + .08)]
    lathe(prof, 26, mat, (x, y, 0)); hz = lambda z: float(np.interp(z, [b for a, b in prof], [a for a, b in prof]))
    for k in range(5):
        z = H * (.24 + k * .13); n = max(5, int(12 * hz(z) / R))
        for i in range(n): a = (i + (k % 2) * .5 + seed) * TAU / n; r = hz(z); box((.20, .24, .11), (x + (r + .02) * math.cos(a), y + (r + .02) * math.sin(a), z), 'mud2', (0, 0, a), bev=.025)
    lathe([(.16, H + .02), (.20, H + .12), (.12, H + .16)], 12, 'mud2', (x, y, 0))
hive(-1.15, .2, 1.75, 4.1, 'mud', 0); hive(1.55, .75, 1.35, 3.2, 'lime', .4); walled((1.6, 1.3, 1.5), (.35, .2, 0), h_par=.2, th=.2, mat='mud2', amp=.03)
for x, y, w, h in ((-1.15, -1.53, .95, 1.75), (1.55, -.58, .72, 1.4)):
    box((w + .42, .62, h + .30), (x, y + .12, 0), 'lime', bev=.10, seg=2, amp=.03, cut=.5); box((w, .05, h), (x, y - .20, 0), 'dark', bev=0); box((w + .34, .16, .13), (x, y - .20, h), 'wood_x', bev=.02)
    sheet(lambda u, v: (x - w / 2 + u * w * .42, y - .25 - .03 * math.sin(u * 14), h - v * (h - .12)), 6, 6, 'rug', th=.02)
jar((-2.35, -1.55, 0), .95, .33, 'clay'); jar((-2.75, -1.1, 0), .65, .24, 'clay_pale'); jar((.35, -1.2, 0), .8, .28, 'clay_dark'); basket((2.55, -.75, 0), .3, .26); box((1.1, .42, .36), (-.0, -1.75, 0), 'stone', bev=.06, amp=.03, cut=.4)
for i in range(6): a = rnd(0, TAU); x, y = 2.1 * math.cos(a) - .3, 1.9 * math.sin(a) + .5; [loft([Vector((x, y, 0)), Vector((x + math.cos(b) * .06, y + math.sin(b) * .06, .18)), Vector((x + math.cos(b) * .16, y + math.sin(b) * .16, .30))], [(.028, .01), (.02, .008), (.004, .003)], 4, 'grass') for b in (0, 1.3, 2.6, 3.9, 5.2)]
NIGHT[:] = [(-1.15, -1.78, 1.1, 32, .1), (1.55, -.84, .9, 22, .1), (.2, -2.6, 1.3, 26, .12)]
finish('beehive', 1024, lod=.4)
