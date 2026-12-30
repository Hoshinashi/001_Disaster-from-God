# 街景小道具一組：陶罐堆、菜圃、水井、陶爐柴堆、乾草、岩石、帳篷（共用一張貼圖）
from props import *
reset(44); palette(); solid('grass', '#6f9a35', '#a9bb52', .8, sc=3); solid('crop', '#5b8f2f', '#8fb744', .7, sc=4); solid('soil', '#6b4527', '#855a34', .95, sc=5, bump=.6); solid('hay', '#d9b24f', '#b98f35', .95, sc=26, bump=1); cloth('goat', '#3b2a22', '#54402f', stripes=[(y, .10, '#c9a46a') for y in (.6, 1.3)], fuzz=1.4); cloth('rug', '#a8323e', '#932a38', stripes=[(z, .05, '#f0d9a0') for z in (.2, .5)], axis='y'); solid('water', '#17606b', '#1f7a80', .1)
def part(name, i, fn):
    PARTS.append(name); PIVOT[name] = (i * 9., 0, 0)
    with Group() as g: fn()
    for o in g.objs: o.data.attributes['part'].data.foreach_set('value', [PARTS.index(name)] * len(o.data.polygons))
    move(g.objs, (i * 9., 0, 0))
def jars(): jar((-.45, 0, 0), 1.05, .37, 'clay'); jar((.35, -.15, 0), .8, .29, 'clay_pale'); jar((.0, -.62, 0), .55, .21, 'clay_dark'); basket((.75, .4, 0), .3, .26); jar((-.1, .5, 0), .7, .25, 'clay_dark')
def garden():
    box((3.4, 2.2, .16), (0, 0, 0), 'soil', bev=.05, amp=.04, cut=.6)
    for s in (-1, 1): box((3.6, .16, .24), (0, s * 1.12, 0), 'mud2', bev=.05, amp=.02, cut=.8); box((.16, 2.3, .24), (s * 1.75, 0, 0), 'mud2', bev=.05, amp=.02, cut=.8)
    for r in range(4):
        for c in range(8):
            x, y = -1.45 + c * .415 + rnd(-.04, .04), -.75 + r * .5 + rnd(-.04, .04); h = rnd(.24, .36)
            for k in range(4): a = k * TAU / 4 + r + c; d = Vector((math.cos(a), math.sin(a), 0)); p = Vector((x, y, .14)); loft([p, p + d * .10 + Vector((0, 0, h * .7)), p + d * .22 + Vector((0, 0, h))], [(.05, .012), (.075, .016), (.006, .004)], 4, 'crop')
def well():
    lathe([(.85, 0), (.88, .30), (.86, .60), (.80, .66), (.60, .66), (.56, .55), (.56, .3)], 16, 'stone'); ball((.56, .56, .03), (0, 0, .34), 'water', u=14, v=4)
    for s in (-1, 1): rod((s * .82, 0, 0), (s * .70, 0, 1.75), .06, 'wood_z', 7)
    rod((-.95, 0, 1.70), (.95, 0, 1.70), .055, 'wood_x', 7); rod((0, 0, 1.70), (0, 0, .95), .016, 'pale_z', 5); jar((0, 0, .62), .36, .14, 'clay_pale'); jar((1.15, -.45, 0), .6, .22, 'clay')
def oven():
    lathe([(.62, 0), (.64, .22), (.56, .52), (.40, .76), (.24, .86), (.20, .83), (.24, .6)], 14, 'mud'); ball((.23, .23, .06), (0, 0, .70), 'dark', u=9, v=5)
    for i in range(9): x = .95 + (i % 3) * .14 + (i // 3) * .06; rod((x, -.35, .07 + (i // 3) * .12), (x, .35, .07 + (i // 3) * .12), .062, 'wood_y', 6)
def hay():
    def sh(c): return tuple(c * (1 + .16 * noise.noise(c * 2.2)))
    ball((.95, .85, .95), (0, 0, .12), 'hay', u=14, v=9, shape=sh); ball((.5, .45, .4), (.95, -.3, .1), 'hay', u=10, v=7, shape=sh); rod((-.2, -.5, .0), (-.75, -.95, 1.5), .03, 'pale_z', 6)
def rocks():
    for x, y, s in ((0, 0, .75), (.85, .25, .48), (-.7, .35, .42), (.35, -.65, .34), (-.45, -.55, .24)): ball((s, s * .85, s * .66), (x, y, s * .22), 'stone', u=9, v=6, rot=(0, 0, x * 3), shape=lambda c, q=x: tuple(c * (1 + .5 * noise.noise(c * 1.7 + Vector((q * 5, q, 0))))))
def tent():
    sheet(lambda u, v: (-2.2 + u * 4.4, -1.5 + v * 3.0, .12 + 1.75 * (1 - abs(v * 2 - 1) ** 1.25) * (.80 + .20 * math.cos((u * 3 % 1 - .5) * math.pi * 2)) ), 18, 12, 'goat', th=.04)
    for x in (-2.1, -.73, .73, 2.1): rod((x, 0, 0), (x, 0, 2.02), .05, 'pale_z', 6)
    for x in (-2.2, 2.2):
        for y in (-1, 1): rod((x, y * 1.45, .15), (x * 1.32, y * 2.1, 0), .015, 'pale_z', 4)
    sheet(lambda u, v: (-1.2 + u * 2.0, -2.5 + v * 1.0, .03), 4, 4, 'rug', th=.03); jar((1.3, -1.9, 0), .7, .25, 'clay')
for i, f in enumerate((jars, garden, well, oven, hay, rocks, tent)): part(f.__name__, i, f)
MARK['ovenfire'] = [0, 0, .62, .5]; finish('props', 1536, ao_dist=1.)
