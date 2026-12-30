# 所多瑪 3D 模型共用工具：幾何、材質、烘焙、匯出（在 Blender 的 Python 模組 bpy 裡執行）
import bpy, bmesh, math, random, os, json
import numpy as np
from mathutils import Vector, Matrix, Euler, noise

TAU = math.tau
GAME = bool(os.environ.get('GAME'))   # 產生遊戲用的輕量模型（../game）；否則產生樣品展示用的精細模型（../models）
# 遊戲版每個模型的（顏色貼圖邊長、三角形上限、凹凸貼圖邊長、夜光貼圖邊長）
GAME_CFG = dict(rich_woman=(384, 1400, 0, 0), tower=(1024, 7000, 768, 512), house=(1024, 4000, 640, 384), cottage=(1024, 3400, 640, 384), beehive=(640, 1900, 384, 256), stall=(640, 1700, 0, 0), wall=(640, 1500, 384, 256), props=(768, 4600, 0, 0),
  palm=(512, 9999, 0, 0), pond=(512, 2600, 0, 0), chariot=(768, 3400, 0, 0), warchariot=(640, 2500, 0, 0), cart=(640, 1900, 0, 0), donkey=(512, 1250, 0, 0), angel=(512, 6500, 0, 0), eye=(512, 4200, 0, 0))
NIGHT = []           # 夜晚光源 (x, y, z, 強度, 半徑)
OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'game' if os.environ.get('GAME') else 'models'))
MAT = {}     # 材質名稱 -> {mat, color, rough, metal, normal}
PARTS = ['body']   # 可動零件名稱（輪子、手、腳…）
PIVOT = {'body': (0, 0, 0)}
MARK = {}    # 特效位置（火盆、光暈…），給遊戲程式使用

def reset(seed=1):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MAT.clear(); PARTS[:] = ['body']; PIVOT.clear(); PIVOT['body'] = (0, 0, 0); MARK.clear(); NIGHT.clear()
    random.seed(seed); noise.seed_set(seed)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    w = bpy.data.worlds.new('w'); sc.world = w

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1.0,)
def rnd(a, b): return a + random.random() * (b - a)

# ------------------------------------------------------------------ 材質節點
class M:
    """小型節點語法糖：M('名稱') 後用 .noise() .mix() … 組合，最後 .done(color, rough, metal, bump)"""
    def __init__(s, name):
        s.name = name; s.m = bpy.data.materials.new(name)
        try: s.m.use_nodes = True
        except Exception: pass
        s.t = s.m.node_tree; s.t.nodes.clear()
        s.co = s.n('ShaderNodeTexCoord').outputs['Object']
        g = s.n('ShaderNodeNewGeometry'); s.nor = g.outputs['Normal']; s.point = g.outputs['Pointiness']
    def n(s, typ, **kw):
        nd = s.t.nodes.new(typ)
        for k, v in kw.items(): setattr(nd, k, v)
        return nd
    def put(s, sock, v):
        if v is None: return
        if hasattr(v, 'is_output'): s.t.links.new(v, sock)
        elif isinstance(v, str): sock.default_value = lin(v)
        else: sock.default_value = v
    def f(s, op, a, b=None, c=None, clamp=False):
        nd = s.n('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)): s.put(nd.inputs[i], v)
        return nd.outputs[0]
    def xyz(s, v=None):
        nd = s.n('ShaderNodeSeparateXYZ'); s.put(nd.inputs[0], v or s.co); return nd.outputs[0], nd.outputs[1], nd.outputs[2]
    def vec(s, x, y, z):
        nd = s.n('ShaderNodeCombineXYZ'); [s.put(nd.inputs[i], v) for i, v in enumerate((x, y, z))]; return nd.outputs[0]
    def scale(s, sx, sy, sz, v=None):
        nd = s.n('ShaderNodeVectorMath', operation='MULTIPLY'); s.put(nd.inputs[0], v or s.co); nd.inputs[1].default_value = (sx, sy, sz); return nd.outputs[0]
    def noise(s, sc=5, det=4, rough=.55, v=None, dist=0):
        nd = s.n('ShaderNodeTexNoise'); s.put(nd.inputs['Vector'], v or s.co)
        nd.inputs['Scale'].default_value = sc; nd.inputs['Detail'].default_value = det; nd.inputs['Roughness'].default_value = rough; nd.inputs['Distortion'].default_value = dist
        return nd.outputs[0]
    def voro(s, sc=5, feature='F1', v=None):
        nd = s.n('ShaderNodeTexVoronoi', feature=feature); s.put(nd.inputs['Vector'], v or s.co); nd.inputs['Scale'].default_value = sc; return nd.outputs[0]
    def smooth(s, v, a, b, lo=0., hi=1.):
        nd = s.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); s.put(nd.inputs[0], v)
        for i, x in enumerate((a, b, lo, hi)): nd.inputs[i + 1].default_value = x
        return nd.outputs[0]
    def mix(s, fac, a, b, mode='MIX'):
        nd = s.n('ShaderNodeMix', data_type='RGBA', blend_type=mode); s.put(nd.inputs[0], fac); s.put(nd.inputs[6], a); s.put(nd.inputs[7], b); return nd.outputs[2]
    def bump(s, h, strength=.5, dist=.03, prev=None):
        nd = s.n('ShaderNodeBump'); nd.inputs['Strength'].default_value = strength; nd.inputs['Distance'].default_value = dist
        s.put(nd.inputs['Height'], h); s.put(nd.inputs['Normal'], prev); return nd.outputs[0]
    def bevel(s, r=.03):
        nd = s.n('ShaderNodeBevel', samples=4); nd.inputs[0].default_value = r; return nd.outputs[0]
    def wall_uv(s):  # 牆面座標：依牆面朝向選 x 或 y 當水平方向，z 當高度
        x, y, z = s.xyz(); nx, ny, nz = s.xyz(s.nor)
        side = s.f('GREATER_THAN', s.f('ABSOLUTE', nx), s.f('ABSOLUTE', ny))
        u = s.f('ADD', s.f('MULTIPLY', x, s.f('SUBTRACT', 1., side)), s.f('MULTIPLY', y, side))
        return u, z, nz
    def done(s, color, rough=.85, metal=0., normal=None):
        b = s.n('ShaderNodeBsdfPrincipled'); o = s.n('ShaderNodeOutputMaterial')
        s.put(b.inputs['Base Color'], color); s.put(b.inputs['Roughness'], rough); b.inputs['Metallic'].default_value = metal
        s.put(b.inputs['Normal'], normal); s.t.links.new(b.outputs[0], o.inputs[0])
        def sock(v, is_color):  # 固定值也包成節點，方便烘焙時接出來
            if hasattr(v, 'is_output'): return v
            nd = s.n('ShaderNodeRGB' if is_color else 'ShaderNodeValue')
            nd.outputs[0].default_value = lin(v) if isinstance(v, str) else v
            return nd.outputs[0]
        MAT[s.name] = dict(mat=s.m, color=sock(color, True), rough=sock(rough, False), metal=sock(metal, False), out=o, bsdf=b, dye=sock(0., False), glow=sock('#000000', True))
        return s.name

def palette():
    """整套共用材質"""
    # 泥磚牆：外層灰泥，剝落處露出日曬泥磚
    def mud(name, plaster, plaster2, brick, cover=.5, stain=True):
        m = M(name); u, z, nz = m.wall_uv()
        br = m.n('ShaderNodeTexBrick', offset=.5); m.put(br.inputs['Vector'], m.vec(u, z, 0.))
        br.inputs['Color1'].default_value = lin(brick); br.inputs['Color2'].default_value = lin('#8f5d34'); br.inputs['Mortar'].default_value = lin('#c9a068')
        br.inputs['Scale'].default_value = 1.; br.inputs['Mortar Size'].default_value = .018; br.inputs['Mortar Smooth'].default_value = .4
        br.inputs['Brick Width'].default_value = .46; br.inputs['Row Height'].default_value = .17
        big = m.noise(.9, 5, .62); fine = m.noise(9, 5, .6); grit = m.noise(42, 2, .5)
        low = m.smooth(z, .0, 1.3, .13, 0.)                 # 牆腳灰泥剝落較多
        edge = m.smooth(m.point, .52, .60, 0., .10)         # 牆角磨損
        mask = m.smooth(m.f('ADD', m.f('ADD', m.f('ADD', big, m.f('MULTIPLY', fine, .16)), low), edge), cover + .13, cover + .165)
        up = m.smooth(nz, .5, .8); mask = m.f('MULTIPLY', mask, m.f('SUBTRACT', 1., up))
        pl = m.mix(m.smooth(m.noise(2.2, 4, .6), .35, .68), plaster, plaster2)
        crack = m.smooth(m.voro(1.7, 'DISTANCE_TO_EDGE', m.scale(1, 1, 1)), .0, .012); pl = m.mix(crack, m.mix(.45, pl, '#7a5230'), pl)
        bc = m.mix(m.smooth(fine, .3, .75, 0, .5), br.outputs[0], '#d2a56a')
        col = m.mix(mask, pl, bc)
        col = m.mix(m.f('MULTIPLY', m.smooth(grit, .55, .75), .22), col, '#f3deb0')     # 稻草與沙粒
        col = m.mix(m.smooth(m.point, .53, .62, 0., .38), col, '#fbe9c0')               # 受光邊緣較亮
        if stain:
            col = m.mix(m.smooth(z, 0., .75, .42, 0.), col, '#80532d')                  # 牆腳塵土
            streak = m.noise(3.2, 3, .5, m.scale(1, 1, .12)); col = m.mix(m.f('MULTIPLY', m.smooth(streak, .56, .74), .26), col, '#8f6238')
        h = m.mix(mask, m.f('ADD', m.f('MULTIPLY', fine, .35), 1.0), m.f('ADD', m.f('MULTIPLY', br.outputs[1], -.55), m.f('MULTIPLY', fine, .5)))
        return m.done(col, .93, 0., m.bump(grit, .22, .012, m.bump(h, .75, .045, m.bevel(.03))))
    mud('mud', '#e2bb82', '#cf9f63', '#b07a45', .50)
    mud('mud2', '#d3a267', '#bf8b50', '#a06a3a', .47)
    mud('lime', '#f1e0bd', '#e2c798', '#b9854f', .60)
    # 木頭
    def wood(name, a, b, ax=2):
        m = M(name); sc = [9, 9, 9]; sc[ax] = 1.1; g = m.noise(3, 5, .6, m.scale(*sc), 1.2); r = m.noise(14, 3, .6, m.scale(*sc))
        c = m.mix(m.smooth(g, .32, .68), a, b); c = m.mix(m.smooth(m.point, .52, .6, 0, .5), c, '#d1a26c')
        return m.done(c, .78, 0., m.bump(r, .5, .01, m.bump(g, .5, .02, m.bevel(.012))))
    for i, k in enumerate('xyz'): wood('wood_' + k, '#5b3a20', '#8b5f38', i)
    wood('pale_z', '#a77f4d', '#cfa871', 2)
    # 金屬
    m = M('gold'); v = m.voro(26); m.done(m.mix(m.smooth(m.point, .44, .56), '#b8741a', '#ffd166'), m.f('ADD', .24, m.f('MULTIPLY', m.noise(8), .2)), 1., m.bump(v, .22, .01, m.bevel(.01)))
    m = M('bronze'); m.done(m.mix(m.smooth(m.noise(6), .45, .7), '#9a5e2a', '#4f7a66'), .48, .9, m.bump(m.noise(20), .3, .01))
    # 陶器
    def clay(name, a, b, band):
        m = M(name); x, y, z = m.xyz(); g = m.noise(7, 4)
        c = m.mix(m.smooth(g, .3, .7), a, b); ring = m.f('SINE', m.f('MULTIPLY', z, 160.))
        c = m.mix(m.f('MULTIPLY', m.smooth(ring, .2, .9), .12), c, '#5b2f18')
        return m.done(c, .72, 0., m.bump(ring, .12, .008, m.bump(g, .3, .01)))
    clay('clay', '#b9663a', '#cf8450', '#000'); clay('clay_pale', '#d7a878', '#e6c397', '#000'); clay('clay_dark', '#7d4527', '#96573a', '#000')
    # 編織物、草蓆
    m = M('wicker'); a = m.n('ShaderNodeTexWave', wave_type='BANDS', bands_direction='Z'); m.put(a.inputs[0], m.co); a.inputs[1].default_value = 9; a.inputs[2].default_value = 2
    c = m.mix(a.outputs[1], '#8a6030', '#dcb673'); m.done(c, .9, 0., m.bump(a.outputs[1], .7, .015))
    m = M('mat'); k = m.n('ShaderNodeTexChecker'); m.put(k.inputs[0], m.scale(9, 9, .01)); k.inputs[3].default_value = 1; c = m.mix(k.outputs[1], '#c79a56', '#e0bd7f')
    m.done(m.mix(m.smooth(m.noise(5), .5, .8, 0, .4), c, '#9a6f38'), .95, 0., m.bump(k.outputs[1], .4, .01))
    # 石、沙、植物、水邊
    m = M('stone'); g = m.noise(3, 6, .65); m.done(m.mix(m.smooth(g, .3, .7), '#a98d68', '#dcc49a'), .9, 0., m.bump(g, .8, .05))
    m = M('leaf'); g = m.noise(1.6, 3); m.done(m.mix(m.smooth(g, .35, .7), '#4f8f34', '#a3c955'), .62, 0.)
    m = M('leaf_dry'); g = m.noise(3, 3); m.done(m.mix(m.smooth(g, .35, .7), '#a07a34', '#cda756'), .8, 0.)
    m = M('date'); g = m.noise(20, 2); m.done(m.mix(m.smooth(g, .35, .65), '#a8481a', '#e08a2a'), .45, 0.)
    m = M('trunk'); x, y, z = m.xyz(); g = m.noise(6, 5, .6, m.scale(1, 1, 2)); m.done(m.mix(m.smooth(m.point, .46, .56), '#5d3f24', '#b58a58'), .92, 0., m.bump(g, .8, .03))
    m = M('dark'); m.done('#2a160b', .95); MAT['dark']['glow'].default_value = lin('#ffb050')   # 夜晚門窗透出燈光
    return MAT

def cloth(name, base, base2=None, stripes=None, pat=None, rough=.86, fuzz=.35, axis='z', cyl=False):
    """布料。stripes=[(中心, 寬度, 色)]：沿 axis 的橫條；pat=(z0,z1,頻率,色A,色B)：三角形幾何紋飾帶"""
    m = M(name); x, y, z = m.xyz(); t = dict(x=x, y=y, z=z)[axis]
    c = m.mix(m.smooth(m.noise(4, 4), .3, .7), base, base2 or base)
    for ce, wd, col in (stripes or []):
        c = m.mix(m.smooth(m.f('ABSOLUTE', m.f('SUBTRACT', t, ce)), wd * .5, wd * .5 + .004, 1., 0.), c, col)
    if pat:
        for z0, z1, fr, ca, cb in (pat if isinstance(pat, list) else [pat]):
            u = m.f('MULTIPLY', m.f('ARCTAN2', y, x), fr / TAU) if cyl else m.f('MULTIPLY', m.wall_uv()[0] if axis != 'x' else y, fr)
            tri = m.f('MULTIPLY', m.f('ABSOLUTE', m.f('SUBTRACT', m.f('FRACT', u), .5)), 2.)
            v = m.n('ShaderNodeMapRange', clamp=False); m.put(v.inputs[0], t); v.inputs[1].default_value = z0; v.inputs[2].default_value = z1; v = v.outputs[0]
            inside = m.f('MULTIPLY', m.f('GREATER_THAN', v, 0.), m.f('LESS_THAN', v, 1.))
            zig = m.f('GREATER_THAN', tri, v)
            c = m.mix(inside, c, m.mix(zig, ca, cb))
    w = m.f('ADD', m.f('SINE', m.f('MULTIPLY', z, 420.)), m.f('SINE', m.f('MULTIPLY', m.f('ADD', x, y), 420.)))
    return m.done(c, rough, 0., m.bump(w, .10 * fuzz, .004, m.bump(m.noise(30, 3), .25 * fuzz, .01)))

def solid(name, a, b=None, rough=.6, metal=0., sc=5, bump=0):
    m = M(name); c = m.mix(m.smooth(m.noise(sc, 3), .3, .7), a, b) if b else a
    return m.done(c, rough, metal, m.bump(m.noise(sc * 6, 3), bump, .01) if bump else None)

# ------------------------------------------------------------------ 幾何
def obj(bm, name, mat, part='body', smooth=True):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free()
    if part not in PARTS: PARTS.append(part); PIVOT.setdefault(part, (0, 0, 0))
    at = me.attributes.new('part', 'INT', 'FACE'); at.data.foreach_set('value', [PARTS.index(part)] * len(me.polygons))
    me.materials.append(MAT[mat]['mat'])
    me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons))
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o

def xf(bm, loc=(0, 0, 0), rot=(0, 0, 0), sc=None):
    if sc: bmesh.ops.transform(bm, matrix=Matrix.Diagonal((*sc, 1)), verts=bm.verts)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4(), verts=bm.verts)

def wobble(bm, amp, sc, off=0):
    for v in bm.verts: v.co += noise.noise_vector(v.co * sc + Vector((off, off * .7, 0))) * amp

def grid_cut(bm, L):
    """把長邊切細，讓手工牆面可以有自然起伏"""
    for _ in range(6):
        es = [e for e in bm.edges if e.calc_length() > L]
        if not es: break
        bmesh.ops.subdivide_edges(bm, edges=es, cuts=1, use_grid_fill=True)

def box(size, loc=(0, 0, 0), mat='mud', rot=(0, 0, 0), bev=.03, seg=1, taper=0, amp=0, sc=1.2, cut=0, part='body', name='box', smooth=True):
    """底部中心為原點的方塊；taper：往上內縮比例"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        k = 1 - taper * (v.co.z + .5); v.co = Vector((v.co.x * size[0] * k, v.co.y * size[1] * k, (v.co.z + .5) * size[2]))
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, min(size) * .45), segments=seg, affect='EDGES', profile=.6)
    if cut: grid_cut(bm, cut)
    if amp:
        for v in bm.verts: v.co += noise.noise_vector((v.co + Vector(loc)) * sc) * amp
    xf(bm, loc, rot); return obj(bm, name, mat, part, smooth)

def walled(size, loc, h_par=.55, th=.34, batter=.03, mat='mud', bev=.09, amp=.045, cut=.75, name='walled'):
    """泥磚量體：有厚女兒牆與下凹屋頂"""
    w, d, h = size; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); H = h + h_par
    for v in bm.verts:
        k = 1 - batter * (v.co.z + .5) * H / 3; v.co = Vector((v.co.x * w * k, v.co.y * d * k, (v.co.z + .5) * H))
    top = max(bm.faces, key=lambda f: f.calc_center_median().z)
    bmesh.ops.inset_region(bm, faces=[top], thickness=th); bm.faces.ensure_lookup_table()
    top = [f for f in bm.faces if f.normal.z > .9 or f.calc_center_median().z > H - .001]; inner = min(top, key=lambda f: max((v.co.xy.length for v in f.verts)))
    r = bmesh.ops.extrude_discrete_faces(bm, faces=[inner]); bmesh.ops.translate(bm, vec=(0, 0, -h_par), verts=r['faces'][0].verts)
    bot = [f for f in bm.faces if f.calc_center_median().z < 1e-4]; bmesh.ops.delete(bm, geom=bot, context='FACES')
    es = [e for e in bm.edges if not e.is_boundary]
    bmesh.ops.bevel(bm, geom=es, offset=bev, segments=2, affect='EDGES', profile=.6)
    grid_cut(bm, cut); wobble(bm, 0, 1)
    for v in bm.verts:
        n = noise.noise_vector((v.co + Vector(loc)) * .9); k = 1 if v.co.z > .05 else 0
        v.co += Vector((n.x, n.y, n.z * 1.3)) * amp * k
    xf(bm, loc); return obj(bm, name, mat)

def cut_box(target, size, loc, rot=(0, 0, 0), arch=False):
    """在牆上挖門窗洞"""
    bm = bmesh.new()
    if arch:
        w, d, h = size; r = w / 2; pts = [(-r, 0), (r, 0)] + [(r * math.cos(a), h - r + r * math.sin(a)) for a in np.linspace(0, math.pi, 13)]
        a = [bm.verts.new((x, -d / 2, z)) for x, z in pts]; b = [bm.verts.new((x, d / 2, z)) for x, z in pts]; n = len(pts)
        bm.faces.new(a); bm.faces.new(b[::-1]); [bm.faces.new((a[(i + 1) % n], a[i], b[i], b[(i + 1) % n])) for i in range(n)]
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    else:
        bmesh.ops.create_cube(bm, size=1); bmesh.ops.transform(bm, matrix=Matrix.Translation((0, 0, size[2] / 2)) @ Matrix.Diagonal((*size, 1)), verts=bm.verts)
    xf(bm, loc, rot); c = obj(bm, 'cut', target.data.materials[0].name)
    md = target.modifiers.new('b', 'BOOLEAN'); md.object = c; md.operation = 'DIFFERENCE'; md.solver = 'EXACT'
    apply(target); bpy.data.objects.remove(c, do_unlink=True)

def apply(o):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me

def ring_mesh(rings, cap=True, closed=True):
    """把一圈圈的點連成曲面"""
    bm = bmesh.new(); R = [[bm.verts.new(p) for p in r] for r in rings]; n = len(R[0])
    for a, b in zip(R, R[1:]):
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            try: bm.faces.new((a[i], a[j], b[j], b[i]))
            except ValueError: pass
    if cap and closed:
        for r, s in ((R[0], -1), (R[-1], 1)):
            c = bm.verts.new(sum((v.co for v in r), Vector()) / n)
            for i in range(n):
                f = (r[i], r[(i + 1) % n], c); bm.faces.new(f if s > 0 else f[::-1])
    return bm

def lathe(prof, seg=20, mat='clay', loc=(0, 0, 0), rot=(0, 0, 0), sc=None, part='body', name='lathe', fold=None, smooth=True, cap=True, ell=1.):
    """旋轉體。prof=[(半徑, 高)]；fold=(深度函式, 皺摺數, 相位)"""
    rings = []
    for r, z in prof:
        ring = []
        for i in range(seg):
            a = TAU * i / seg; k = 1
            if fold: k += fold[0](z) * (math.cos(fold[1] * a + fold[2]) * .7 + math.cos((fold[1] * 1.6 // 1) * a + fold[2] * 2.3 + z * 1.5) * .3)
            ring.append((r * k * math.cos(a), r * k * math.sin(a) * ell, z))
        rings.append(ring)
    bm = ring_mesh(rings, cap); xf(bm, loc, rot, sc); return obj(bm, name, mat, part, smooth)

def frames(pts):
    """沿路徑的平行傳輸座標系"""
    P = [Vector(p) for p in pts]; T = [(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized() for i in range(len(P))]
    up = Vector((0, 0, 1)) if abs(T[0].z) < .9 else Vector((0, 1, 0)); U = [T[0].cross(up).normalized()]
    for i in range(1, len(P)):
        u = U[-1] - T[i] * U[-1].dot(T[i]); U.append(u.normalized() if u.length > 1e-6 else U[-1])
    return P, T, U, [t.cross(u) for t, u in zip(T, U)]

def loft(pts, rad, seg=10, mat='mud', part='body', name='loft', smooth=True, cap=True, loc=(0, 0, 0), rot=(0, 0, 0), sc=None, phase=0):
    """沿路徑放樣。rad：每點半徑，數字或 (rx, ry)"""
    P, T, U, V = frames(pts); rings = []
    for i, p in enumerate(P):
        r = rad[i] if isinstance(rad, (list, tuple)) else rad; rx, ry = r if isinstance(r, (list, tuple)) else (r, r)
        rings.append([p + U[i] * math.cos(TAU * k / seg + phase) * rx + V[i] * math.sin(TAU * k / seg + phase) * ry for k in range(seg)])
    bm = ring_mesh(rings, cap); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); xf(bm, loc, rot, sc); return obj(bm, name, mat, part, smooth)

def curve(ctrl, n=12):
    """Catmull-Rom 平滑曲線取樣"""
    C = [Vector(c) for c in ctrl]; C = [C[0] * 2 - C[1]] + C + [C[-1] * 2 - C[-2]]; out = []
    m = len(C) - 3
    for k in range(n):
        t = k / (n - 1) * m; i = min(int(t), m - 1); f = t - i; a, b, c, d = C[i:i + 4]
        out.append(.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return out

def ball(r, loc=(0, 0, 0), mat='gold', part='body', u=16, v=10, rot=(0, 0, 0), name='ball', shape=None):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=1)
    rr = r if isinstance(r, (tuple, list)) else (r, r, r)
    for w in bm.verts:
        w.co = Vector((w.co.x * rr[0], w.co.y * rr[1], w.co.z * rr[2]))
        if shape: w.co = Vector(shape(w.co))
    xf(bm, loc, rot); return obj(bm, name, mat, part)

def torus(R, r, loc=(0, 0, 0), rot=(0, 0, 0), mat='gold', part='body', seg=28, s2=8, sc=None, name='torus'):
    rings = [[((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)) for b in [TAU * k / s2 for k in range(s2)]] for a in [TAU * i / seg for i in range(seg + 1)]]
    bm = ring_mesh(rings, cap=False); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); xf(bm, loc, rot, sc); return obj(bm, name, mat, part)

def rod(a, b, r=.05, mat='wood_z', seg=8, part='body', r2=None, bend=0):
    a, b = Vector(a), Vector(b); return loft([a, a.lerp(b, .5) + Vector((bend, bend * .5, 0)), b], [r, r * .97, r2 or r * .94], seg, mat, part, 'rod')

def sheet(fn, nu, nv, mat, part='body', th=.02, name='sheet', smooth=True):
    """薄片（布、葉）：fn(u,v)->xyz，加上厚度"""
    bm = bmesh.new(); g = [[bm.verts.new(fn(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
    for i in range(nu):
        for j in range(nv): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.normal_update()   # 接合頭尾，避免接縫
    if th: bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=th)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces) if th else None
    return obj(bm, name, mat, part, smooth)

def remesh(objs, voxel, tris, mat, part='body', smooth_it=6, name='organic'):
    """把多個重疊的量體融合成一體的有機外形（動物用）"""
    o = join(objs); md = o.modifiers.new('r', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = voxel; md.use_smooth_shade = True
    s = o.modifiers.new('s', 'SMOOTH'); s.iterations = smooth_it; s.factor = .5
    apply(o); n = len(o.data.polygons) * 2; d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, tris / n); apply(o)
    bm = bmesh.new(); bm.from_mesh(o.data); bpy.data.objects.remove(o, do_unlink=True); bmesh.ops.triangulate(bm, faces=bm.faces)
    for l in list(bm.faces.layers.int): bm.faces.layers.int.remove(l)
    return obj(bm, name, mat, part)

def join(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    return bpy.context.view_layer.objects.active

def move(objs, loc=(0, 0, 0), rot=(0, 0, 0), sc=1):
    mx = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(sc, 4)
    for o in objs: o.data.transform(mx)
    return objs

def dye(*names):
    """標記可以換色的布料／毛色：遊戲裡同一個模型能染成不同顏色"""
    for n in names: MAT[n]['dye'].default_value = 1.

def flatten(objs):
    """把多零件的模型併回主體（例如騎士坐在驢背上，手腳不需要再動）"""
    for o in objs: o.data.attributes['part'].data.foreach_set('value', [0] * len(o.data.polygons))
    return objs

class Group:
    """記錄 with 區塊內建立的物件，方便整組移動"""
    def __enter__(s): s.b = set(bpy.data.objects.keys()); s.pre = set(bpy.data.objects); return s
    def __exit__(s, *a): s.objs = [o for o in bpy.data.objects if o not in s.pre]

# ------------------------------------------------------------------ 烘焙與匯出
def srgb(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)

FAST = bool(os.environ.get('FAST'))   # 快速預覽：貼圖減半、少取樣
def finish(asset, res=1024, ao_dist=2., ao=.9, ground=True, ao_samples=36, flat=35, margin=6, tint=(.36, .20, .12), lod=0):
    from PIL import Image
    sc = bpy.context.scene; os.makedirs(OUT, exist_ok=True)
    if GAME: res, tris, rn, rg = GAME_CFG.get(asset, (384, 850, 0, 0)); ao_samples = 28
    if FAST: res //= 2; ao_samples = 12
    o = join([x for x in bpy.data.objects if x.type == 'MESH']); o.name = asset
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5); bm.to_mesh(o.data); bm.free()
    bpy.ops.object.mode_set(mode='OBJECT') if bpy.context.mode != 'OBJECT' else None
    o.data.set_sharp_from_angle(angle=math.radians(flat))
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='UVMap')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0025, area_weight=.3)
    bpy.ops.object.mode_set(mode='OBJECT')
    if ground:
        g = bmesh.new(); bmesh.ops.create_grid(g, size=30, x_segments=1, y_segments=1); me = bpy.data.meshes.new('g'); g.to_mesh(me); g.free(); go = bpy.data.objects.new('ground', me); sc.collection.objects.link(go)
        o.select_set(True); bpy.context.view_layer.objects.active = o
    sc.world.light_settings.distance = ao_dist
    used = [MAT[s.material.name] for s in o.material_slots if s.material]
    img = {}
    def bake(kind, samples, src=None, half=False):
        rs = res // 2 if half else res; im = bpy.data.images.new(kind, rs, rs, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
        for u in used:
            t = u['mat'].node_tree; nd = t.nodes.new('ShaderNodeTexImage'); nd.image = im; t.nodes.active = nd; nd.select = True; u['_n'] = nd
            if src:
                e = t.nodes.new('ShaderNodeEmission'); t.links.new(u[src], e.inputs[0]); t.links.new(e.outputs[0], u['out'].inputs[0]); u['_e'] = e
        sc.cycles.samples = samples; sc.cycles.use_denoising = False
        bpy.ops.object.bake(type='EMIT' if src else kind, margin=margin, margin_type='EXTEND')
        for u in used:
            t = u['mat'].node_tree; t.nodes.remove(u['_n'])
            if src: t.nodes.remove(u['_e']); t.links.new(u['bsdf'].outputs[0], u['out'].inputs[0])
        a = np.empty(rs * rs * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(rs, rs, 4)[::-1, :, :3]
        if half: a = np.asarray(Image.fromarray(a[..., 0].copy()).resize((res, res), Image.BICUBIC))[..., None]   # 陰影很柔和，半解析度就夠
        return a
    def save_img(n, a, q, size=0):
        im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
        if size and size < im.width: im = im.resize((size, size), Image.LANCZOS)
        im.save(f'{OUT}/{asset}_{n}.webp', quality=q, method=6)
    col = bake('color', 2, 'color'); rough = bake('rough', 1, 'rough')[..., :1]; metal = bake('metal', 1, 'metal')[..., :1]
    nor = bake('NORMAL', 2 if not FAST else 1); occ = bake('AO', ao_samples, half=True)[..., :1]
    if GAME: return finish_game(o, asset, res, tris, rn, rg, bake, save_img, occ, col, rough, metal, nor, ao, tint, used, go if ground else None)
    k = 1 - ao * (1 - occ); shade = k + (1 - k) * np.array(tint) * .55       # 陰影帶一點暖色，不會死黑
    save = lambda n, a, q: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{asset}_{n}.webp', quality=q, method=6)
    save('col', srgb(col * shade), 84); save('nrm', nor, 80); save('orm', np.concatenate([occ, rough, metal], 2).reshape(res // 2, 2, res // 2, 2, 3).mean((1, 3)), 76)
    if ground: bpy.data.objects.remove(go, do_unlink=True)
    split_export(o, asset, lod, res)

def split_export(o, asset, lod, res, tris=0):
    sc = bpy.context.scene
    # 依零件拆開並設定旋轉中心
    pid = np.empty(len(o.data.polygons), np.int32); o.data.attributes['part'].data.foreach_get('value', pid)
    base = o.data; res_objs = []
    for i, p in enumerate(PARTS):
        if not (pid == i).any(): continue
        me = base.copy(); b = bmesh.new(); b.from_mesh(me); b.faces.ensure_lookup_table(); bmesh.ops.delete(b, geom=[f for f in b.faces if pid[f.index] != i], context='FACES')
        pv = Vector(PIVOT[p]); bmesh.ops.translate(b, verts=b.verts, vec=-pv); b.to_mesh(me); b.free(); me.materials.clear()
        no = bpy.data.objects.new(p, me); no.location = pv; sc.collection.objects.link(no); res_objs.append(no)
    bpy.data.objects.remove(o, do_unlink=True)
    if tris:                                             # 遊戲版：減面後直接輸出
        n = sum(len(x.data.polygons) for x in res_objs)
        if n > tris:
            for x in res_objs: d = x.modifiers.new('d', 'DECIMATE'); d.ratio = max(tris / n, .38 if x.name.startswith('wheel') else 0, min(1, 60 / len(x.data.polygons))); apply(x)
    bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in res_objs]; bpy.context.view_layer.objects.active = res_objs[0]
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{asset}.glb', export_format='GLB', use_selection=True, export_materials='NONE', export_yup=True, export_tangents=False, export_attributes=False, export_animations=False)
    print(f'[{asset}] 三角形 {sum(len(x.data.polygons) for x in res_objs)}，貼圖 {res}px，零件 {[x.name for x in res_objs]}')
    if lod:                                              # 遊戲用輕量版：減面、共用同一組貼圖
        for x in res_objs: d = x.modifiers.new('d', 'DECIMATE'); d.ratio = lod; apply(x)
        bpy.ops.export_scene.gltf(filepath=f'{OUT}/{asset}.lod.glb', export_format='GLB', use_selection=True, export_materials='NONE', export_yup=True, export_attributes=False, export_animations=False)
        print(f'   輕量版三角形 {sum(len(x.data.polygons) for x in res_objs)}')
    json.dump(MARK, open(f'{OUT}/{asset}.json', 'w'))

def finish_game(o, asset, res, tris, rn, rg, bake, save, occ, col, rough, metal, nor, ao, tint, used, go):
    """遊戲版輸出：顏色已含陰影；orm 的 R＝可染色區、G＝粗糙度、B＝金屬感；另外烘焙夜晚火光"""
    sc = bpy.context.scene; k = 1 - ao * (1 - occ); shade = k + (1 - k) * np.array(tint) * .55
    save('col', srgb(col * shade), 72); mask = bake('dye', 1, 'dye')[..., :1]
    save('orm', np.concatenate([mask, rough, metal], 2), 62, max(128, res // 3))
    m = mask[..., 0] > .5
    if m.any(): MARK['lum'] = round(float(((col * shade) @ np.array([.30, .55, .15]))[m].mean()), 4)   # 可染色區的平均亮度，遊戲換色時用
    if rn: save('nrm', nor, 56, rn)
    if rg:
        for x, y, z, p, r in NIGHT:
            l = bpy.data.lights.new('l', 'POINT'); l.energy = p; l.color = (1, .50, .18); l.shadow_soft_size = r; b = bpy.data.objects.new('l', l); b.location = (x, y, z); sc.collection.objects.link(b)
        rs = rg * 2 if not FAST else rg; im = bpy.data.images.new('night', rs, rs, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; nds = []
        for u in used: t = u['mat'].node_tree; nd = t.nodes.new('ShaderNodeTexImage'); nd.image = im; t.nodes.active = nd; nds.append((t, nd))
        sc.cycles.samples = 90 if not FAST else 24; sc.cycles.max_bounces = 3; b = sc.render.bake; b.use_pass_direct = b.use_pass_indirect = b.use_pass_color = True
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='DIFFUSE', margin=6, margin_type='EXTEND'); [t.nodes.remove(nd) for t, nd in nds]
        a = np.empty(rs * rs * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(rs, rs, 4)[::-1, :, :3]
        from PIL import Image, ImageFilter
        g = bake('glow', 1, 'glow'); st = g.shape[0] // rs if g.shape[0] >= rs else 1; g = np.stack([np.asarray(Image.fromarray(g[..., i].copy()).resize((rs, rs), Image.BOX)) for i in range(3)], 2)
        n = 1 - np.exp(-(a * 1.0 + g * .9)); q = Image.fromarray((srgb(n) * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)); save('ngt', np.asarray(q) / 255., 70, rg)
    if go: bpy.data.objects.remove(go, do_unlink=True)
    split_export(o, asset, 0, res, tris)
