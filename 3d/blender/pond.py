# 綠洲水池：石砌池緣、蘆葦、草叢、睡蓮（水面由網頁端即時繪製）
from props import *
reset(5); palette(); solid('grass', '#6f9a35', '#a9bb52', .8, sc=3); solid('reed', '#5f8a34', '#8fa748', .8, sc=3); solid('lotus', '#f4b6cf', '#fff0f4', .6); solid('silt', '#8c7a4c', '#c4a469', .95, sc=2, bump=.4); solid('pad', '#3f7d3a', '#5d9a48', .5)
R = lambda a: 3.0 + .42 * math.sin(a * 2 + .6) + .26 * math.sin(a * 3 + 2) + .12 * math.sin(a * 5)
E = .72
def bank(u, v):
    a = u * TAU; r = R(a) + [1.35, .62, .12, -.30, -1.0][min(4, int(v * 4 + .001))]; h = [-.03, .12, .17, -.10, -.34][min(4, int(v * 4 + .001))]
    n = noise.noise(Vector((math.cos(a) * r, math.sin(a) * r, 0)) * 1.1) * (.10 if h > -.02 else .0); return (r * math.cos(a) * (1 + n * .3), r * math.sin(a) * E, h + n)
sheet(bank, 64, 4, 'silt', th=0)
for i in range(44):
    a = i / 44 * TAU + rnd(-.03, .03); r = R(a) + rnd(-.10, .16); s = rnd(.15, .29)
    def sh(c, q=i): n = noise.noise(c * 4 + Vector((q, q, 0))) ; return tuple(c * (1 + n * .5))
    ball((s, s * rnd(.8, 1.1), s * rnd(.6, .8)), (r * math.cos(a), r * math.sin(a) * E, .10), 'stone', u=9, v=6, rot=(0, 0, rnd(0, 6)), shape=sh)
def tuft(x, y, h, n, mt, sp=.16, w=.03):
    for i in range(n):
        a = rnd(0, TAU); q = rnd(0, sp); l = h * rnd(.6, 1.1); d = Vector((math.cos(a), math.sin(a), 0)); p = Vector((x, y, 0)) + d * q
        loft([p, p + d * l * .10 + Vector((0, 0, l * .55)), p + d * l * rnd(.25, .5) + Vector((0, 0, l))], [(w, w * .3), (w * .8, w * .25), (.004, .003)], 4, mt)
for a, n in ((2.2, 12), (2.45, 14), (2.7, 10), (5.6, 9), (.35, 10)):
    r = R(a) - .15; x, y = r * math.cos(a), r * math.sin(a) * E; tuft(x, y, 1.45, n, 'reed', .24, .026)
    for i in range(3): q = (x + rnd(-.2, .2), y + rnd(-.2, .2)); rod((q[0], q[1], 0), (q[0] + .05, q[1], 1.35), .014, 'reed', 5); loft([(q[0] + .05, q[1], 1.30), (q[0] + .055, q[1], 1.42), (q[0] + .06, q[1], 1.62)], [.03, .042, .02], 7, 'wood_z')
for i in range(26): a = rnd(0, TAU); r = R(a) + rnd(.35, 1.0); tuft(r * math.cos(a), r * math.sin(a) * E, rnd(.22, .42), 9, 'grass')
for x, y, s in ((1.2, -.7, .34), (1.75, -.45, .26), (1.35, -.15, .22), (-1.5, .55, .30), (-1.1, .8, .22)):
    lathe([(.01, .0), (s, .012), (s * .98, .022), (.01, .012)], 16, 'pad', (x, y, -.035))
for x, y in ((1.32, -.62), (-1.42, .62)):
    for k, (m, el, L) in enumerate(((7, .35, .20), (6, .85, .17), (4, 1.2, .13))):
        for i in range(m): a = i * TAU / m + k * .4; d = Vector((math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el))); o = Vector((x, y, .0)); loft([o, o + d * L * .6, o + d * L], [(.02, .01), (.045, .014), (.004, .003)], 6, 'lotus')
    ball(.03, (x, y, .06), 'date', u=8, v=5)
MARK['water'] = [[R(i / 48 * TAU) * math.cos(i / 48 * TAU), R(i / 48 * TAU) * math.sin(i / 48 * TAU) * E] for i in range(48)]
finish('pond', 1024, ao_dist=.8)
