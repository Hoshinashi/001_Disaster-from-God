# 四足動物產生器：馬、驢、牛共用同一套骨架，用參數改變體型
from props import *

SPEC = dict(
  horse=dict(body=[(-.95, 1.14, .10, .13), (-.80, 1.12, .27, .30), (-.45, 1.07, .32, .35), (0, 1.02, .31, .34), (.40, 1.05, .30, .37), (.66, 1.10, .24, .33), (.84, 1.13, .10, .16)],
             neck=[(.52, 1.18, .20, .36), (.78, 1.48, .155, .28), (.98, 1.78, .125, .20), (1.06, 1.92, .11, .14)],
             head=[(.99, 1.93, .110, .14), (1.17, 1.90, .125, .165), (1.34, 1.75, .098, .118), (1.47, 1.63, .088, .096), (1.53, 1.58, .058, .064)],
             ear=(.98, 2.05, .075, .20, .045), eye=(1.20, 1.93, .108), fz=.96, hz=1.02, leg=1.0, hump=0),
  donkey=dict(body=[(-.78, .92, .09, .12), (-.64, .90, .23, .26), (-.3, .86, .27, .30), (.05, .84, .27, .30), (.38, .86, .24, .30), (.58, .90, .18, .26), (.70, .92, .08, .14)],
             neck=[(.45, .95, .15, .25), (.68, 1.14, .115, .18), (.84, 1.32, .10, .14), (.90, 1.42, .09, .12)],
             head=[(.84, 1.42, .10, .12), (1.00, 1.40, .115, .15), (1.20, 1.24, .09, .10), (1.36, 1.11, .085, .09), (1.42, 1.07, .06, .06)],
             ear=(.84, 1.52, .085, .36, .065), eye=(1.02, 1.42, .106), fz=.78, hz=.83, leg=.80, hump=0),
  bull=dict(body=[(-1.0, 1.10, .12, .16), (-.85, 1.06, .33, .34), (-.45, 1.02, .39, .40), (0, 1.02, .41, .43), (.42, 1.10, .41, .50), (.72, 1.10, .33, .42), (.92, 1.06, .14, .22)],
             neck=[(.55, 1.22, .28, .42), (.88, 1.32, .23, .34), (1.10, 1.40, .18, .24)],
             head=[(1.04, 1.46, .16, .18), (1.24, 1.42, .18, .20), (1.46, 1.24, .13, .14), (1.62, 1.10, .125, .12), (1.68, 1.06, .09, .08)],
             ear=(1.06, 1.48, .20, .20, .05), eye=(1.28, 1.44, .165), fz=.92, hz=.92, leg=.94, hump=.16))

def quad(kind, mat, hoof='dark', gait=.18, solid_mat=None, parts=True, tris=2600, mane=None, eye='eyeball', prefix=''):
    s = SPEC[kind]; k = s['leg']; hoof = solid_mat or hoof
    P = lambda L: [(x, 0, z) for x, z, *_ in L]; Rr = lambda L: [(a, b) for *_, a, b in L]
    B = [loft(P(s['body']), Rr(s['body']), 20, mat), loft(P(s['neck']), Rr(s['neck']), 16, mat), loft(P(s['head']), Rr(s['head']), 16, mat)]
    hx, hz = s['head'][1][0], s['head'][1][1]; B.append(ball((.13, s['head'][1][2] * .98, .13), (hx + .02, 0, hz - .07), mat))
    for y in (-1, 1): B.append(ball((.05, .03, .035), (hx + .08, y * s['eye'][2] * .86, s['eye'][1] + .035), mat, u=8, v=6))
    if s['hump']: B.append(ball((.34, .26, .28), (.45, 0, 1.50), mat)); B.append(loft([(1.12, 0, 1.20), (.95, 0, .86), (.62, 0, .72)], [(.05, .10), (.06, .15), (.05, .12)], 10, mat))
    legs = []
    fx, rx = s['body'][-2][0] - .10, s['body'][1][0] + .14
    for nm, x, y, front, sw in (('FL', fx, 1, True, 1), ('FR', fx, -1, True, -1), ('HL', rx, 1, False, -1), ('HR', rx, -1, False, 1)):
        yy = y * (.16 if kind != 'bull' else .24) * (1 if kind != 'donkey' else .85); z0 = s['fz'] if front else s['hz']; g = gait * sw; part = prefix + 'leg' + nm if parts else 'body'
        if parts:
            if part not in PARTS: PARTS.append(part)
            PIVOT[part] = (x, yy, z0)
        fat = 1.45 if kind == 'bull' else 1
        if front: c = [(x, yy, z0), (x + g * .35, yy, z0 * .72), (x + g * .75 + .015, yy, z0 * .52), (x + g * .9 - (.05 if g < 0 else 0), yy, z0 * .24), (x + g - (.06 if g < 0 else 0), yy, .09 * k)]; r = [(.14, .15), (.095, .105), (.07, .072), (.047, .05), (.058, .062)]
        else: c = [(x - .02, yy, z0), (x + .06 + g * .3, yy, z0 * .74), (x - .07 + g * .6, yy, z0 * .50), (x - .04 + g * .9, yy, z0 * .24), (x + g, yy, .09 * k)]; r = [(.17, .22), (.125, .15), (.066, .08), (.05, .052), (.06, .064)]
        r = [(a * fat, b * fat) for a, b in r]
        pts = curve(c, 13); rr = [(float(np.interp(i / 12, np.linspace(0, 1, 5), [q[0] for q in r])), float(np.interp(i / 12, np.linspace(0, 1, 5), [q[1] for q in r]))) for i in range(13)]
        (legs if parts else B).append(loft(pts, rr, 10, mat, part))
        e = pts[-1]; lathe([(.085 * fat * k, 0), (.082 * fat * k, .04), (.066 * fat * k, .12 * k)], 12, hoof, (e.x + .012, e.y, 0), part=part)
    remesh(B, .03, tris, mat, 'body', 5)
    ex, ez, ey, eh, ew = s['ear']
    for y in (-1, 1):
        if kind == 'bull': loft(curve([(ex, y * .12, ez + .02), (ex - .02, y * .28, ez + .02), (ex - .04, y * .38, ez - .05)], 6), [(.02, .03), (.05, .035), (.055, .03), (.05, .03), (.035, .02), (.01, .01)], 8, mat)
        else: loft(curve([(ex, y * ey * .8, ez - .05), (ex - .02, y * ey * 1.25, ez + eh * .5), (ex + .02, y * ey * 1.35, ez + eh)], 7), [(ew * q, ew * .55 * q) for q in (.7, .95, 1.05, 1, .8, .5, .12)], 8, mat)
        ball((.030, .016, .032), (s['eye'][0], y * s['eye'][2], s['eye'][1]), solid_mat or eye, u=10, v=8)
        if not solid_mat: ball(.008, (s['eye'][0] + .008, y * (s['eye'][2] + .015), s['eye'][1] + .013), 'white', u=6, v=4)
        hd = s['head'][-1]; ball((.02, .012, .016), (hd[0] + .015, y * hd[2] * .72, hd[1] + .02), solid_mat or 'dark', u=6, v=5)
        if kind == 'bull': loft(curve([(1.10, y * .10, 1.60), (1.12, y * .36, 1.68), (1.22, y * .44, 1.92), (1.30, y * .34, 2.08)], 10), [.062, .06, .057, .053, .048, .042, .035, .027, .018, .006], 9, solid_mat or 'gold')
    # 鬃毛與尾巴
    if mane:
        nk = curve([(x - b * .80, 0, z + b * .62) for x, z, a, b in s['neck']] + [(s['neck'][-1][0] + .08, 0, s['neck'][-1][1] + .14)], 30)
        for i, p in enumerate(nk):
            L = (.33 if kind == 'horse' else .10) * (1 - .3 * abs(i / 29 - .5)) * rnd(.85, 1.15); sd = 1 if i % 2 else -1; up = kind == 'donkey'
            q = [p + Vector((.02, 0, -.03)), p + Vector((-.03, sd * .035, .06)), p + Vector((-.05, sd * (.03 if up else .13), .10 if up else -.02)), p + Vector((-.05, sd * (.02 if up else .17), .14 if up else -L))]
            loft(curve(q, 7), [(.040 * w, .018 * w) for w in (.8, 1, 1.05, 1, .85, .6, .1)], 6, mane)
        if kind == 'horse': [loft(curve([(1.02, y, 2.05), (1.16, y * 1.4, 2.06), (1.26, y * 1.6, 1.92)], 6), [(.04 * w, .02 * w) for w in (.7, 1, 1, .8, .5, .1)], 6, mane) for y in (-.03, .035)]
    bx, bz = s['body'][0][0], s['body'][0][1]; tm = mane or mat; tL = .95 * k
    for i in range(5 if mane else 1):
        o = (i - 2) * .03 if mane else 0
        q = curve([(bx + .06, 0, bz + .06), (bx - .12, o * .5, bz + .06), (bx - .22, o * 1.6, bz - tL * .5), (bx - .16 - .02 * i, o * 2.4, bz - tL * (1 - .05 * abs(i - 2)))], 10)
        w = (.035, .045, .055, .06, .062, .06, .055, .045, .03, .006) if mane and kind == 'horse' else (.03, .028, .025, .022, .02, .02, .045, .05, .04, .006)
        loft(q, list(w), 7, tm)
