# 人物產生器：P 決定身材比例（Q 版／寫實），look 決定服裝
from props import *

Q = dict(R=.30, hs=(1.0, .94, .95), jaw=.20, zc=1.245, zn=.985, zs=.90, sw=.235, ze=.69, zh=.50, neck=.085, chest=(.80, .222), waist=(.60, .205), hip=(.48, .245), limb=1.0, hand=.060, foot=1.0, eye=1.0, leg=.44, lx=.11, out=.085)
REAL = dict(R=.128, hs=(.83, .97, 1.12), jaw=.26, zc=1.615, zn=1.46, zs=1.405, sw=.205, ze=1.12, zh=.865, neck=.058, chest=(1.27, .182), waist=(1.03, .150), hip=(.90, .180), limb=.80, hand=.047, foot=.92, eye=.50, leg=.88, lx=.085, out=.045)

def hair_mat(name, a, b, style, P):
    """curl＝近東浮雕常見的小鬈髮；strand＝梳順的長髮"""
    m = M(name); R = P['R']; g = m.noise(3 / R, 3)
    if style == 'curl': v = m.voro(4.6 / R); h = m.f('SUBTRACT', 1., v); c = m.mix(m.smooth(v, .15, .75), b, a); return m.done(c, .62, 0., m.bump(h, 1., R * .30))
    x, y, z = m.xyz(); w = m.f('SINE', m.f('ADD', m.f('MULTIPLY', m.f('ARCTAN2', y, x), 46.), m.f('MULTIPLY', g, 7.))); return m.done(m.mix(m.smooth(w, -.6, .9), a, b), .42, 0., m.bump(w, .7, R * .05))

class Person:
    def __init__(s, P, skin='#c98f5f', skin2='#b87c4c'):
        s.P = P; s.R = P['R']; s.c = Vector((0, 0, P['zc'])); s.real = P is REAL
        m = M('skin'); x, y, z = m.xyz(); R = s.R
        def spot(px, py, pz, r): d = m.n('ShaderNodeVectorMath', operation='DISTANCE'); m.put(d.inputs[0], m.co); d.inputs[1].default_value = (px, py, pz); return m.smooth(d.outputs[1], r * .2, r, 1., 0.)
        c = m.mix(m.smooth(m.noise(6, 3), .3, .7, 0, .6), skin, skin2)
        for sx in (-1, 1): c = m.mix(m.f('MULTIPLY', spot(sx * R * .60, -R * .72, P['zc'] - R * .34, R * .36), .42), c, '#d2553a')
        m.done(c, .58, 0.)
        solid('white', '#ffffff', rough=.3); solid('eyeball', '#1a0f0a', rough=.12); solid('lip', '#a5503c', rough=.5); solid('leather', '#6b3f1f', '#83522b', .7, bump=.2); solid('lapis', '#1d4fa0', '#2c66bd', .35); solid('carnelian', '#b8321c', '#d2512e', .3); solid('linen', '#efe4c8', '#ddcda6', .9, bump=.2)
        for part, px, pz in (('armL', P['sw'], P['zs'] - .03), ('armR', -P['sw'], P['zs'] - .03), ('legL', P['lx'], P['leg']), ('legR', -P['lx'], P['leg'])): PARTS.append(part); PIVOT[part] = (px, 0, pz)
        PARTS.append('head'); PIVOT['head'] = (0, 0, P['zn'])
    # 頭部表面座標：az 從正前方起算，pol 從頭頂起算
    def hp(s, az, pol, k=1., dz=0.):
        a, b, c = s.P['hs']; z = math.cos(pol); q = math.sin(pol); j = 1 - s.P['jaw'] * max(0, -z) ** 1.3
        return s.c + Vector((math.sin(az) * q * a * j, -math.cos(az) * q * b * (1 - s.P['jaw'] * .45 * max(0, -z)), z * c)) * s.R * k + Vector((0, 0, dz))
    def head(s, brow='#24160d', lash=False, age=False):
        R = s.R; e = s.P['eye']; solid('brow', brow, rough=.8)
        def sh(c):
            c = c.normalized(); pol = math.acos(max(-1, min(1, c.z))); az = math.atan2(c.x, -c.y); return s.hp(az, pol) - s.c
        ball(1, s.c, 'skin', 'head', 28, 20, shape=sh)
        loft([(0, .012, s.P['zs'] - .05), (0, .008, s.P['zn']), (0, 0, s.P['zc'] - R * .7)], [s.P['neck'] * 1.12, s.P['neck'], s.P['neck']], 12, 'skin', 'head')
        ex, ep = (.40, 1.62) if not s.real else (.36, 1.55)
        for sx in (-1, 1):
            p = s.hp(sx * ex, ep, .965); w = R * (.125 if not s.real else .115); h = R * (.185 if not s.real else .075)
            if s.real: ball((R * .15, R * .06, R * .085), s.hp(sx * ex, ep, .955), 'white', 'head', 12, 8, (0, 0, sx * ex)); ball((R * .068, R * .05, R * .072), s.hp(sx * ex, ep, 1.0), 'eyeball', 'head', 10, 8, (0, 0, sx * ex))
            else:
                ball((w, R * .07, h), p, 'eyeball', 'head', 14, 10, (0, 0, sx * ex)); ball((w * .33, R * .03, h * .30), p + Vector((-w * .30, -R * .062, h * .40)), 'white', 'head', 8, 6); ball((w * .16, R * .03, h * .14), p + Vector((w * .34, -R * .058, -h * .42)), 'white', 'head', 6, 5)
            if lash: loft([s.hp(sx * (ex - .17), ep - .10 * (1 if s.real else 1.6), 1.0), s.hp(sx * ex, ep - .14 * (1 if s.real else 1.7), 1.02), s.hp(sx * (ex + .27), ep - .08, 1.01)], [R * .018, R * .034, R * .012], 6, 'eyeball', 'head')
            bz = ep - (.30 if not s.real else .24); loft(curve([s.hp(sx * (ex - .19), bz + (-.015 if lash else .02), 1.0), s.hp(sx * (ex + .02), bz - .055, 1.025), s.hp(sx * (ex + .27), bz + .03, 1.0)], 6), [R * q * (.7 if lash else 1.2) for q in (.030, .044, .046, .040, .028, .010)], 6, 'brow', 'head')
            ball((R * .10, R * .17, R * .24), s.hp(sx * 1.60, 1.66, .97), 'skin', 'head', 10, 8, (0, 0, sx * .25))
        if s.real: loft(curve([s.hp(0, 1.44, .97), s.hp(0, 1.60, 1.08), s.hp(0, 1.80, 1.26), s.hp(0, 1.90, 1.07)], 8), [(R * q, R * q * .9) for q in (.05, .07, .085, .11, .14, .15, .11, .04)], 10, 'skin', 'head')
        else: ball(tuple(R * q * (.72 if lash else 1) for q in (.115, .13, .12)), s.hp(0, 1.80, 1.01), 'skin', 'head', 12, 9)
        mz = 2.10 if not s.real else 2.12; loft(curve([s.hp(-.20, mz - .03, .995), s.hp(0, mz + .04, 1.0), s.hp(.20, mz - .03, .995)], 7), [R * q * (1.25 if lash else 1) for q in (.012, .026, .034, .036, .034, .026, .012)], 6, 'lip', 'head')
    def cap(s, mat, lim, k=1.09, wave=.02, n=26, th=.02, lump=0., nu=48, nv=12, start=0.):
        """頭髮／頭巾：lim(az)=往下覆蓋到的角度"""
        def f(u, v):
            az = math.pi + u * TAU; a = abs((az + math.pi) % TAU - math.pi); pol = start + (lim(a) - start) * v; kk = k + wave * math.sin(az * n) * v ** .5
            p = s.hp(az, pol, kk); return p + (p - s.c).normalized() * noise.noise(p * (9 / s.R * .3)) * lump * s.R
        return sheet(f, nu, nv, mat, 'head', th * s.R / .3)
    def band(s, pol, k, r, mat, part='head', tilt=0., seg=6, flat=1.):
        pts = [s.hp(TAU * i / 36, pol + tilt * math.cos(TAU * i / 36), k) for i in range(37)]; return loft(pts, [(r * flat, r)] * 37, seg, mat, part, cap=False)
    def beard(s, mat, L=.5, w=1.75, top=1.92, th=.10, grooves=34, tip=.6):
        R = s.R
        def f(u, v):
            az = (u - .5) * 2 * w; a = abs(az) / w; p0 = top + .36 - 1.02 * a ** 1.35; pol = p0 + (2.75 - p0) * min(1, v * 1.25); k = 1.03 + th * math.sin(min(1, v * 1.4) * math.pi * .55) * (1 - a ** 4) + .012 * math.sin(az * grooves)
            p = s.hp(az, pol, k); d = max(0, v - .45) / .55; return p + Vector((-p.x * .45 * d * tip * 1.4, -R * .10 * d, -L * R * d ** 1.2 * math.cos(az * .8)))
        sheet(f, 40, 12, mat, 'head', R * .06)
        for sx in (-1, 1): loft(curve([s.hp(0, 1.985, 1.04), s.hp(sx * .22, 1.99, 1.06), s.hp(sx * .50, 2.17, 1.04)], 7), [R * q for q in (.040, .062, .066, .060, .048, .032, .012)], 7, mat, 'head')
    # 身體與衣服
    def robe(s, mat, hem_z, hem_r, fold=.07, nf=9, prof_top=None, ell=.80, seg=44, collar=1.25):
        P = s.P; zc_, rc = P['chest']; zw, rw = P['waist']; zh, rh = P['hip']; s.ell = ell
        pr = [(hem_r * .90, hem_z + .012), (hem_r, hem_z), (hem_r * .985, hem_z + .03)]
        for t in (.25, .5, .75): pr.append((hem_r + (rh - hem_r) * t ** .8, hem_z + .03 + (zh - hem_z - .03) * t))
        pr += [(rh, zh), (rw * 1.03, (zh + zw) / 2 + .02), (rw, zw), (rw * 1.02, zw + .03), (rc * .99, (zw + zc_) / 2), (rc, zc_), (P['sw'] * .97, (zc_ + P['zs']) / 2 + .01), (P['sw'] * .80, P['zs'] - .012), (P['sw'] * .52, P['zs'] + .022), (P['neck'] * collar, P['zs'] + .045)]
        s.prof = pr; amp = lambda z: fold * max(0, min(1, (zw - z) / (zw - hem_z))) ** .8 if z < zw else .006
        s.amp = amp; s.nf = nf; return lathe(pr, seg, mat, ell=ell, fold=(amp, nf, .6), name='robe')
    def rz(s, z): q = sorted((z_, r_) for r_, z_ in s.prof[1:]); return float(np.interp(z, [a[0] for a in q], [a[1] for a in q]))
    def surf(s, th, z, k=1.0, off=0.):
        zz = min(z, s.P['zs'] + .045); r = s.rz(zz) * k + off + .02 * (s.P['hip'][1] / .245) * (1 if zz < s.P['waist'][0] else 0); return Vector((math.sin(th) * r, -math.cos(th) * r * s.ell, z))
    def belt(s, mat, h=.055, buckle='gold', z=None):
        z = z or s.P['waist'][0]; r = s.rz(z); lathe([(r * .98, z - h / 2), (r + .014, z - h / 2 + .006), (r + .018, z), (r + .014, z + h / 2 - .006), (r * .98, z + h / 2)], 32, mat, ell=s.ell, cap=False)
        if buckle: p = s.surf(0, z, 1, .012); ball((.042, .014, .042), p, buckle, u=14, v=8); ball((.018, .012, .018), p + Vector((0, -.012, 0)), 'carnelian', u=8, v=6)
    def sash(s, mat, x=.0, L=.28, w=.085, fringe='gold'):
        z0 = s.P['waist'][0] - .015
        def f(u, v): z = z0 - v * L; th = x / .2 + (u - .5) * w / .2; p = s.surf(th, z, 1.02, .016 + .03 * v); return p
        sheet(f, 5, 7, mat, th=.012)
        for i in range(5): p = f((i + .5) / 5, 1); loft([p, p + Vector((0, 0, -.045))], [.009, .012], 5, fringe)
    def shawl(s, mat, zmid, amp, w, th0=-1.2, fringe=None, nu=60):
        """斜披的流蘇披巾"""
        top = s.P['zs'] + .035
        def f(u, v, o=0.):
            th = th0 + u * TAU; z = zmid + amp * math.cos(th - th0) + (.5 - v) * w; lift = max(0, z - s.P['zs'] + .02)
            zz = min(z, top + .02 * math.sin(v * math.pi)); p = s.surf(th, zz, 1.06 - .5 * lift, .016 + o + .008 * math.sin(th * 7 + v * 5)); return p
        sheet(f, nu, 6, mat, th=.014)
        if fringe:
            def g(u, v): p = f(u, 1, .004); return p + Vector((0, 0, -v * (.040 + .014 * (int(u * nu * 1.5) % 2)))) + (p - Vector((0, 0, p.z))).normalized() * .012 * v
            sheet(g, int(nu * 1.5), 1, fringe, th=.01)
    def collar(s, rows=3):
        """寬版串珠項圈"""
        P = s.P; r0, r1 = P['neck'] * 1.30, P['sw'] * .74; cols = ('gold', 'lapis', 'gold', 'carnelian', 'gold')
        for i in range(rows):
            t = (i + .5) / rows; r = r0 + (r1 - r0) * t; z = P['zs'] + .062 - .085 * t ** 1.6; n = int(20 + 14 * t)
            for j in range(n): a = TAU * j / n; ball((.017, .017, .013), (r * math.sin(a), -r * math.cos(a) * (.86 + .10 * t), z - .016 * max(0, math.cos(a)) * t), cols[i % 5], u=7, v=5)
    def chain(s, drop, medal=.03, mat='gold', r=.008):
        P = s.P; pts = []
        for i in range(25): a = -2.1 + 4.2 * i / 24; k = math.cos(a / 2.1 * math.pi / 2); z = P['zs'] + .04 - drop * k ** 1.5; pts.append(s.surf(a * .62, z, 1.02, .018))
        loft(pts, r, 6, mat)
        if medal: p = pts[12] + Vector((0, -.012, -medal * .8)); ball((medal, medal * .35, medal), p, mat, u=14, v=8); ball((medal * .45, medal * .3, medal * .45), p + Vector((0, -medal * .22, 0)), 'lapis', u=8, v=6)
    def arm(s, sx, sleeve=None, upto=.45, pose='rest', bracelets=2, part=None, cuff=None, flare=1.25):
        P = s.P; part = part or ('armL' if sx > 0 else 'armR'); k = P['limb']; a = Vector((sx * (P['sw'] - .025), 0, P['zs'] - .045)); o = P['out']
        W = {'rest': [(sx * (P['sw'] + o * .75), .015, P['ze']), (sx * (P['sw'] + o * .85), -.075, P['zh'])],
             'raise': [(sx * (P['sw'] + o * 1.2), -.06, P['ze'] + .02), (sx * (P['sw'] + o * .85), -.24, P['ze'] + (P['ze'] - P['zh']) * .62)],
             'staff': [(sx * (P['sw'] + o * 1.1), -.03, P['ze'] + .0), (sx * (P['sw'] + o * 1.3), -.21, P['ze'] + .0)],
             'carry': [(sx * (P['sw'] + o * .8), -.05, P['ze'] - .005), (sx * (P['sw'] - .06), -.27, P['ze'] - .035)],
             'up': [(sx * (P['sw'] + o * 1.9), -.04, P['zs'] + .10), (sx * (P['R'] * .92), -.06, P['zc'] + P['R'] * .98)],
             'rein': [(sx * (P['sw'] + o * .9), -.06, P['ze'] + .02), (sx * (P['sw'] - .02), -.30, P['ze'] + .04)],
             'reach': [(sx * (P['sw'] + o * 1.6), -.08, P['ze'] + .06), (sx * (P['sw'] + o * 2.2), -.26, P['ze'] + .02)]}[pose]
        c = curve([a, W[0], W[1]], 13); rad = [float(np.interp(i / 12, [0, .15, .5, .62, 1], [.066, .070, .056, .055, .042])) * k * 1.12 for i in range(13)]
        loft(c, rad, 12, 'skin', part)
        if sleeve:
            m = max(3, int(12 * upto) + 1); q = c[:m]; loft(q, [r * (1.12 + (flare - 1) * (i / (m - 1)) ** 1.6) + .008 for i, r in enumerate(rad[:m])], 16, sleeve, part); d = (q[-1] - q[-2]).normalized()
            if cuff: rr = rad[m - 1] * (1.12 + flare - 1) + .010; loft([q[-1] - d * .028, q[-1] + d * .006], rr * 1.04, 16, cuff, part)
            ball(rad[0] * 1.13 + .008, a + Vector((-sx * .012, 0, -.004)), sleeve, part, 12, 9)
        h = c[-1]; d = (c[-1] - c[-2]).normalized(); H = P['hand']; f = Vector((0, -1, 0)); f = (f - d * f.dot(d)).normalized() if abs(f.dot(d)) < .95 else Vector((0, 0, 1)); n = d.cross(f)
        for i in range(bracelets): t = 11 - i * .9; p = c[int(t)].lerp(c[min(12, int(t) + 1)], t % 1); u = f; loft([p + (f * math.cos(b) + n * math.sin(b)) * (rad[int(t)] + .010) for b in [TAU * j / 16 for j in range(17)]], .0095 if not s.real else .007, 6, 'gold', part, cap=False)
        grip = pose in ('raise', 'staff', 'carry', 'rein'); pm = h + d * H * .75
        rot = Matrix((n, f, d)).transposed().to_euler()
        ball((H * .55, H * .82, H * .95), pm, 'skin', part, 12, 9, rot)
        for i in range(4):
            y = (i - 1.5) * H * .40; b = pm + f * -y + d * H * .55; L = H * (1.0, 1.12, 1.05, .82)[i]
            q = [b, b + d * L * .55, b + d * L] if not grip else [b, b + d * H * .30 - n * sx * H * .35, b - d * H * .15 - n * sx * H * .75]
            loft(q, [H * .24, H * .22, H * .13], 7, 'skin', part)
        b = pm + f * H * .62; loft([b - d * H * .3, b + f * H * .35 + d * H * .25, b + f * H * .30 + d * H * .75] if not grip else [b - d * H * .2, b + f * H * .2 - n * sx * H * .4, b - n * sx * H * .85], [H * .28, H * .25, H * .14], 7, 'skin', part)
        s.hand = getattr(s, 'hand', {}); s.hand[sx] = (pm - n * sx * H * .45, d, part); return c
    def legs(s, bare=True, sandal='leather', gold=False):
        P = s.P; F = P['foot']
        for sx in (-1, 1):
            part = 'legL' if sx > 0 else 'legR'; x = sx * P['lx']; k = P['limb'] * F
            loft(curve([(x * .9, .01, P['leg'] + .06), (x, 0, P['leg'] * .55), (x, .025, .10 * F)], 9), [(q * k, q * k) for q in (.095, .092, .088, .082, .080, .076, .066, .052, .046)], 12, 'skin' if bare else 'linen', part)
            fs = lambda c: (c.x * (1 + .25 * (-c.y > .02)), c.y, max(c.z, -.028 * F))
            ball((.055 * F, .125 * F, .055 * F), (x, -.045 * F, .055 * F), 'skin', part, 14, 9, shape=fs)
            sheet(lambda u, v: (x + (u - .5) * .125 * F * (1 - .25 * (2 * v - 1) ** 4), -.175 * F + v * .265 * F, .012), 6, 8, sandal, part, .014)
            for y, zz, r in ((-.10, .058, .062), (-.02, .085, .058)): loft([(x + math.cos(b) * r * F * 1.06, y * F, .02 + max(0, math.sin(b)) * zz * F * 1.12) for b in np.linspace(0, math.pi, 9)], .011, 5, 'gold' if gold else sandal, part)
            if gold: loft([(x + .058 * k / F * math.cos(b) * 1.0, .022 + .058 * k / F * math.sin(b), .13 * F) for b in [TAU * j / 16 for j in range(17)]], .010, 6, 'gold', part, cap=False)
    def turn(s):
        """改成面向 +x（前進方向）"""
        move([o for o in bpy.data.objects if o.type == 'MESH'], rot=(0, 0, math.pi / 2)); r = Matrix.Rotation(math.pi / 2, 3, 'Z')
        for k in PIVOT: PIVOT[k] = tuple(r @ Vector(PIVOT[k]))
        for k in MARK: MARK[k] = [list(r @ Vector(v[:3])) + list(v[3:]) for v in MARK[k]]
