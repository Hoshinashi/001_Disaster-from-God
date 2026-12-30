# 梯形巨塔：四層泥磚平台、扶壁、彩繪飾帶、紅毯長階、頂端金牛像
from animals import *
reset(7); palette()
cloth('blueband', '#1d4e86', '#255d9a', pat=[(2.44, 2.72, 1.6, '#f0b93c', '#1d4e86'), (4.89, 5.17, 1.6, '#f0b93c', '#1d4e86'), (6.94, 7.22, 1.6, '#f0b93c', '#1d4e86')])
cloth('carpet', '#9d1f2c', '#8a1a27'); cloth('banner', '#6d2380', '#5a1c6b', stripes=[(z, .06, '#f0b93c') for z in (9.0, 9.25, 10.9)])
solid('ember', '#ff7a1a', '#ffb03a')
SZ = [16, 12.7, 9.5, 6.6]; HT = [2.8, 2.45, 2.05, 1.6]; z = 0
for i, (S, H) in enumerate(zip(SZ, HT)):
    walled((S, S, H), (0, 0, z), h_par=.34, th=.42, batter=.035, mat='mud' if i % 2 == 0 else 'lime', bev=.08, amp=.045, cut=1.0)
    e = S / 2; nb = [5, 4, 3, 2][i]
    for sd in range(4):                                   # 扶壁
        a = sd * math.pi / 2
        for j in range(-nb, nb + 1):
            t = j * (S - 1.3) / 2 / nb
            if sd == 0 and abs(t) < 2.2: continue
            c, s = math.cos(a), math.sin(a); q = (t, -e + .02); box((.72 if i < 3 else .6, .42, H - .52), (q[0] * c - q[1] * s, q[0] * s + q[1] * c, z), 'mud2' if i % 2 == 0 else 'mud', (0, 0, a), bev=.05, taper=.03)
        if i < 3:                                         # 飾帶與金飾
            q = (0, -e * (1 - .035 * (H - .3) / 3) - .02); box((S * .966, .10, .40), (-q[1] * s if 0 else (q[0] * math.cos(a) - q[1] * math.sin(a)), q[0] * math.sin(a) + q[1] * math.cos(a), z + H - .44 + .02), 'blueband', (0, 0, a), bev=.02)
        for j in range(-2, 3):                            # 階梯形城垛
            t = j * (S - .9) / 4; q = (t, -e * (1 - .035 * H / 3) + .16)
            if sd == 0 and i < 3 and abs(t) < 1.9: continue
            for w, h0, hh in ((1.25, 0, .34), (.68, .32, .34)): box((w, .42, hh), (q[0] * math.cos(a) - q[1] * math.sin(a), q[0] * math.sin(a) + q[1] * math.cos(a), z + H + .30 + h0), 'mud2' if i % 2 == 0 else 'mud', (0, 0, a), bev=.05)
    z += H
# 中央長階
n = 24; z3 = sum(HT[:3]); y1, y0 = -SZ[2] / 2 + .3, -SZ[2] / 2 - 6.9; run, rise = (y1 - y0) / n, z3 / n; W = 2.7
def stairs(w, off, mat, lift=0., solidb=True):
    bm = bmesh.new(); prof = []
    for i in range(n): prof += [(y0 + i * run, i * rise), (y0 + i * run, (i + 1) * rise)]
    prof.append((y1, z3)); L = [[bm.verts.new((s * w / 2, y - lift, zz + lift)) for y, zz in prof] for s in (-1, 1)]
    for i in range(len(prof) - 1): bm.faces.new((L[0][i], L[1][i], L[1][i + 1], L[0][i + 1]))
    if solidb: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if not e.is_boundary and abs(e.verts[0].co.x - e.verts[1].co.x) > .1], offset=.035, segments=1, affect='EDGES')
    return obj(bm, 'stairs', mat)
stairs(W, 0, 'lime'); stairs(1.25, 0, 'carpet', .035, False)
for i in range(n): box((1.27, .035, .035), (0, y0 + i * run - .045, (i + 1) * rise - .005), 'gold', bev=0)
for s in (-1, 1):                                         # 階梯兩側斜牆
    bm = bmesh.new(); pr = [(y0 - .55, 0), (y0 - .55, .62), (y1, z3 + .55), (y1, 0)]
    A = [bm.verts.new((s * W / 2, y, zz)) for y, zz in pr]; B = [bm.verts.new((s * (W / 2 + .5), y, zz)) for y, zz in pr]
    bm.faces.new(A); bm.faces.new(B[::-1]); [bm.faces.new((A[(i + 1) % 4], A[i], B[i], B[(i + 1) % 4])) for i in range(4)]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.07, segments=2, affect='EDGES'); grid_cut(bm, 1.1); wobble(bm, .03, 1.1); obj(bm, 'side', 'mud2')
    x = s * (W / 2 + .85); box((1.05, 1.05, 1.0), (x + s * .1, y0 - .55, 0), 'mud2', bev=.08, amp=.03, cut=.5); brazier((x + s * .1, y0 - .55, 1.0), 1.0)
    jar((s * 3.3, y0 + 1.6, 0), 1.25, .42, 'clay'); jar((s * 4.2, y0 + 1.9, 0), .95, .34, 'clay_pale'); jar((s * 3.8, y0 + 1.1, 0), .7, .26, 'clay_dark')
# 頂層：金牛像、祭壇、四根旗柱
T = sum(HT)
box((3.4, 2.3, .28), (0, .35, T), 'lime', bev=.05); box((2.9, 1.7, .62), (0, .45, T + .28), 'gold', bev=.05)
for i in range(7): box((.16, .06, .40), (-1.2 + i * .4, -.42, T + .40), 'blueband', bev=.01)
with Group() as g: quad('bull', 'gold', gait=.10, solid_mat='gold', parts=False, tris=3800)
move(g.objs, (-.32, .45, T + .90), (0, 0, 0), 1.12)
torus(.40, .05, (.98, .45, T + 2.52), (0, 1.1, 0), 'gold', seg=20, s2=6); 
for sx in (-1, 1):
    for y in (-1.9, 2.3):
        x = sx * 2.45; rod((x, y, T), (x, y, T + 2.9), .10, 'gold', 10); ball(.19, (x, y, T + 3.02), 'gold', u=14, v=9); lathe([(.26, 0), (.26, .12), (.14, .2)], 14, 'lime', (x, y, T))
        rod((x - .42, y - .02, T + 2.55), (x + .42, y - .02, T + 2.55), .035, 'gold', 6)
        sheet(lambda u, v, x=x, y=y: (x - .36 + u * .72, y - .07 - .05 * math.sin(u * 8 + v * 3) * v, T + 2.52 - v * 1.75 * (1 - .16 * abs(u - .5) * 2)), 10, 12, 'banner', th=.02)
brazier((-1.35, -2.25, T), .95); brazier((1.35, -2.25, T), .95)
NIGHT[:] = [(s * (W / 2 + .95), y0 - .55, 2.6, 700, .25) for s in (-1, 1)] + [(s * 1.35, -2.25, T + 1.5, 520, .25) for s in (-1, 1)] + [(s * 5.6, -8.9, 1.4, 160, .2) for s in (-1, 1)] + [(0, -7.2, 4.2, 120, .3), (0, 2.6, T + 1.2, 160, .2)]
finish('tower', 1792, ao_dist=3, lod=.5)
