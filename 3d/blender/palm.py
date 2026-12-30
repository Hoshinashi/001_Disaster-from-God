# 棗椰樹：鱗片狀樹幹、羽狀複葉、果串
from props import *
reset(11); palette()
H = 5.2; tr = curve([(0, 0, -.05), (.10, .02, 1.4), (.34, .02, 3.1), (.78, 0, H)], 22); rr = [.30 - .10 * min(1, i / 5) - .02 * i / 21 + (.05 if i > 19 else 0) for i in range(22)]
loft(tr[::3 if GAME else 1] + ([tr[-1]] if GAME else []), rr[::3 if GAME else 1] + ([rr[-1]] if GAME else []), 7 if GAME else 12, 'trunk')
P, Tn, U, V = frames(tr)
LT = GAME                                                # 遊戲版：葉片較少較寬
for i in range(46 if not LT else 11):                                      # 枯葉柄留下的鱗片
    t = i / (46 if not LT else 11) * 20.4; k = int(t); f = t - k; c = P[k].lerp(P[k + 1], f); a = i * 2.399; r = rr[k]; d = U[k] * math.cos(a) + V[k] * math.sin(a)
    loft([c + d * r * .75, c + d * (r + .045) + Vector((0, 0, .10)), c + d * (r + .085) + Vector((0, 0, .24))], [(.085, .05), (.075, .045), (.028, .02)], 6, 'trunk')
top = P[-1] + Vector((0, 0, .05)); ball((.26, .26, .32), top, 'trunk', u=12, v=8)
def frond(a, el, L, dry=False, droop=1.):
    d = Vector((math.cos(a), math.sin(a), 0)); n = 13 if not LT else 5; pts = []
    for i in range(n + 1):
        s = i / n; pts.append(top + d * (L * (s * math.cos(el) * (1 - .10 * s * s))) + Vector((0, 0, L * (s * math.sin(el) - droop * .62 * s * s))))
    mt = 'leaf_dry' if dry else 'leaf'; loft(pts, [(.05 * (1 - .85 * i / n), .035 * (1 - .85 * i / n)) for i in range(n + 1)], 5, 'leaf_dry' if dry else 'leaf')
    bm = bmesh.new(); m = 26 if not LT else 10
    for i in range(3 if not LT else 2, m + 1):
        s = i / m; k = min(int(s * n), n - 1); f = s * n - k; p = pts[k].lerp(pts[k + 1], f); t = (pts[k + 1] - pts[k]).normalized(); side = t.cross(Vector((0, 0, 1))).normalized(); up = side.cross(t)
        ln = L * .30 * math.sin(min(1, s * 1.25 + .12) * math.pi * .86 + .15) ** .8 + .10; wd = .052 if not LT else .15
        for sg in (-1, 1):
            o = (side * sg * .86 + t * .62 + up * .24).normalized(); q = p + o * ln * .55 + up * .03; e = p + o * ln - Vector((0, 0, ln * .30)) + noise.noise_vector(p * 3 + d) * .05; w = t * wd
            v = [bm.verts.new(x) for x in (p - w * .5, p + w * .5, q + w, q - w * .7, e)]; bm.faces.new((v[0], v[1], v[2], v[3])); bm.faces.new((v[3], v[2], v[4]))
    obj(bm, 'leaflets', mt, smooth=False)
NF = 9 if not LT else 6
for i in range(NF): frond(i * TAU / NF + rnd(-.12, .12), rnd(.72, .98), rnd(2.5, 2.8))
for i in range(NF): frond((i + .5) * TAU / NF + rnd(-.12, .12), rnd(.22, .46), rnd(2.5, 2.8), droop=1.05)
for i in range(5 if not LT else 2): frond(i * TAU / (5 if not LT else 2) + .3, -.28, rnd(1.5, 1.8), dry=True, droop=.75)
for i in range(4 if not LT else 3):                      # 果串
    a = i * TAU / 4 + .5; d = Vector((math.cos(a), math.sin(a), 0)); q = curve([top, top + d * .42 + Vector((0, 0, .12)), top + d * .66 + Vector((0, 0, -.42))], 7); loft(q, .025, 5, 'leaf_dry')
    for j in range(14 if not LT else 4): b = j * 2.4; h = j / (14 if not LT else 4); ball((.072, .072, .098) if not LT else (.13, .13, .17), q[-1] + Vector((math.cos(b) * .13 * (1 - h * .5), math.sin(b) * .13 * (1 - h * .5), .18 - h * .55)), 'date', u=5, v=4)
finish('palm', 1024, ao_dist=1.0, ao=.6, tint=(.45, .5, .2))
