# 天使：白袍金飾、三層羽翼（可拍動）、光環
from human import *
reset(6); palette(); P = Q; p = Person(P, '#e6b48c', '#d9a077'); hair_mat('hair', '#7d4a1c', '#b9782f', 'curl', P)
solid('feather', '#ffffff', '#f8f1e2', .6, sc=5); solid('featherG', '#ffe9b0', '#f3cf7a', .5, sc=6); solid('halo', '#ffe08a', rough=.3)
cloth('robe', '#fffdf6', '#f1e9d8', fuzz=.5, stripes=[(-.02, .05, '#f0b93c'), (.05, .014, '#f0b93c')]); cloth('mantle', '#f3d58a', '#e6bf62', fuzz=.5)
hem = -.10; p.robe('robe', hem, .40, .11, 11); p.belt('gold', .06, 'gold'); p.sash('mantle', .08, .36, .08); p.shawl('mantle', .745, .14, .11, -1.25, None)
p.legs(gold=True); move([o for o in bpy.data.objects if o.data.attributes['part'].data[0].value in (PARTS.index('legL'), PARTS.index('legR'))], (0, .03, -.16))
p.arm(1, 'robe', .72, 'reach', 1, flare=1.5, cuff='mantle'); p.arm(-1, 'robe', .72, 'reach', 1, flare=1.5, cuff='mantle')
p.head('#8a5a26', lash=True); p.cap('hair', lambda a: .90 + .85 * min(1, a / 1.25) ** 1.4 + .70 * max(0, min(1, (a - 1.25) / .5)), 1.13, .020, 15, .03, lump=.16, nu=72, nv=16); p.band(1.12, 1.16, .014, 'gold', tilt=-.08); ball((.030, .014, .030), p.hp(0, 1.04, 1.20), 'lapis', 'head', 12, 8)
for sx in (-1, 1):
    part = 'wingL' if sx > 0 else 'wingR'; PARTS.append(part); PIVOT[part] = (sx * .07, .17, .80)
    bone = curve([(sx * .06, .17, .78), (sx * .30, .29, 1.06), (sx * .66, .32, 1.32), (sx * .98, .27, 1.20)], 30); loft(bone, [.040 - .022 * i / 29 for i in range(30)], 8, 'feather', part)
    def quill(b, d, L, w, mat, off):
        nrm = Vector((0, 1, 0)); side = d.cross(nrm).normalized(); b = b + nrm * off
        def f(u, v): t = u; ww = w * (math.sin(min(1, t * 1.15 + .10) * math.pi * .62 + .25) if t < .86 else math.sqrt(max(0, 1 - ((t - .86) / .14) ** 2)) * .80); return b + d * L * t + side * (v - .5) * 2 * ww + nrm * (.010 * (1 - (2 * v - 1) ** 2) - .10 * t * t * L)
        sheet(f, 10, 4, mat, part, .010); loft([b, b + d * L * .5 + nrm * .018, b + d * L * .93 - nrm * .03 * L], [.007, .005, .002], 4, 'featherG', part)
    for layer, (n, L0, L1, w, mat) in enumerate(((14, .50, .98, .088, 'feather'), (13, .32, .58, .080, 'feather'), (12, .19, .32, .066, 'featherG'))):
        for i in range(n):
            t = (i + .4) / n; b = bone[min(29, int(t * 29))]; a = -1.52 + 1.75 * t ** 1.5 + layer * .02; d = Vector((sx * math.cos(a) * (1 if a > -1.57 else -1), .10, math.sin(a))).normalized(); quill(b, d, L0 + (L1 - L0) * math.sin(t * 1.9), w, mat, -.014 * layer - .003 * (i % 2) + .02)
PARTS.append('halo'); PIVOT['halo'] = (0, .02, P['zc'] + .47); torus(.25, .022, (0, .02, P['zc'] + .47), (.18, 0, 0), 'gold', 'halo', 40, 10); torus(.30, .008, (0, .02, P['zc'] + .47), (.18, 0, 0), 'gold', 'halo', 40, 6)
MARK['halo'] = [[0, 0, P['zc'], P['R']]]
p.turn(); finish('angel', 1024, ao_dist=.22, ao=.55, ground=False, flat=75, tint=(.75, .58, .42))
