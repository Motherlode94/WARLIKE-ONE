"""Générateur de portraits illustrés originaux (SVG 4:5) pour WarLike Ebook.

Usage : python3 tools/portraits/faces.py tools/portraits/cast.json assets/characters

Chaque visage a sa propre géométrie (largeur, longueur, mâchoire, yeux, nez, bouche,
sourcils), dérivée du nom du personnage puis ajustée selon l'âge apparent.
Les champs de cast.json peuvent forcer n'importe quelle valeur.
"""
import hashlib, json, os, random, sys

SKIN = {  # base, ombre
    'd1': ('#4a2f24', '#36211a'), 'd2': ('#5e3b2c', '#462c20'), 'd3': ('#704d38', '#573a29'),
    'm1': ('#8a5d42', '#6f4a33'), 'm2': ('#a5714f', '#87593d'), 'm3': ('#b98462', '#9a6a4d'),
    'l1': ('#d1a080', '#b2846a'), 'l2': ('#e2b898', '#c49b7d'), 'l3': ('#edc9ad', '#d0ab90'),
}
HAIR = {'black': '#17141a', 'dark': '#2a1f1c', 'brown': '#4b3022', 'auburn': '#7a3a22',
        'blond': '#c59a55', 'grey': '#8d8d93', 'white': '#d9d6d2', 'blue': '#2b4f8f', 'violet': '#5b2e7a'}


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('"', '&quot;')


def darker(hex_color, k=0.72):
    h = hex_color.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return '#%02x%02x%02x' % (int(r * k), int(g * k), int(b * k))


class Face:
    """Géométrie du visage, dérivée du nom puis de l'âge."""

    def __init__(self, p):
        rnd = random.Random(int(hashlib.md5(p['name'].encode()).hexdigest()[:8], 16))
        age = p.get('age', 'adult')
        self.age = age
        self.cx, self.cy = 200, 168
        self.fw = rnd.uniform(62, 70)            # demi-largeur
        self.fh = rnd.uniform(84, 94)            # demi-hauteur
        self.jaw = rnd.uniform(0.50, 0.70)       # largeur de mâchoire relative
        self.eye_dx = rnd.uniform(25, 30)
        self.eye_w = rnd.uniform(9.5, 12)
        self.eye_h = rnd.uniform(5.2, 7)
        self.eye_y = self.cy - rnd.uniform(4, 12)
        self.brow_gap = rnd.uniform(11, 16)
        self.brow_w = rnd.uniform(3.5, 5.5)
        self.brow_tilt = rnd.uniform(-3, 4)
        self.nose_len = rnd.uniform(26, 34)
        self.nose_w = rnd.uniform(9, 15)
        self.mouth_w = rnd.uniform(15, 22)
        self.lip = rnd.uniform(3.2, 5)
        if p.get('jaw') == 'square':
            self.jaw = 0.78
        elif p.get('jaw') == 'round':
            self.jaw, self.fw = 0.72, self.fw + 3
        if age == 'child':
            self.fw, self.fh, self.jaw = 66, 76, 0.66
            self.eye_w, self.eye_h, self.eye_dx = 12.5, 8.2, 25
            self.eye_y = self.cy + 4
            self.nose_len, self.nose_w = 18, 9
            self.mouth_w, self.brow_w = 14, 3.2
        elif age == 'young':
            self.eye_h += 0.6
            self.nose_len -= 2
        elif age in ('mature', 'elder'):
            self.eye_h -= 0.8
            self.fh += 2
        for k in ('fw', 'fh', 'eye_dx', 'eye_w', 'eye_h', 'nose_len', 'nose_w', 'mouth_w'):
            if k in p:
                setattr(self, k, p[k])
        self.top = self.cy - self.fh
        self.chin = self.cy + self.fh
        self.L, self.R = self.cx - self.fw, self.cx + self.fw

    def outline(self):
        cx, cy, fw, fh, jw = self.cx, self.cy, self.fw, self.fh, self.fw * self.jaw
        t, c = self.top, self.chin
        return (f'M{cx} {t:.1f} C{cx + fw * .92:.1f} {t:.1f} {cx + fw:.1f} {cy - fh * .45:.1f} {cx + fw:.1f} {cy - 6:.1f} '
                f'C{cx + fw:.1f} {cy + fh * .42:.1f} {cx + jw:.1f} {c - 10:.1f} {cx} {c:.1f} '
                f'C{cx - jw:.1f} {c - 10:.1f} {cx - fw:.1f} {cy + fh * .42:.1f} {cx - fw:.1f} {cy - 6:.1f} '
                f'C{cx - fw:.1f} {cy - fh * .45:.1f} {cx - fw * .92:.1f} {t:.1f} {cx} {t:.1f}Z')


def hair_back(style, c, f):
    L, R, t, cy = f.L, f.R, f.top, f.cy
    if style == 'long':
        return f'<path d="M{L - 14:.0f} {cy - 20:.0f} Q{L - 18:.0f} {t - 22:.0f} 200 {t - 26:.0f} Q{R + 18:.0f} {t - 22:.0f} {R + 14:.0f} {cy - 20:.0f} L{R + 30:.0f} {cy + 150:.0f} Q200 {cy + 168:.0f} {L - 30:.0f} {cy + 150:.0f}Z" fill="{c}"/>'
    if style == 'wavy':
        return (f'<path d="M{L - 16:.0f} {cy - 20:.0f} Q{L - 20:.0f} {t - 24:.0f} 200 {t - 28:.0f} Q{R + 20:.0f} {t - 24:.0f} {R + 16:.0f} {cy - 20:.0f} '
                f'Q{R + 40:.0f} {cy + 30:.0f} {R + 24:.0f} {cy + 70:.0f} Q{R + 44:.0f} {cy + 110:.0f} {R + 22:.0f} {cy + 140:.0f} Q200 {cy + 160:.0f} {L - 22:.0f} {cy + 140:.0f} '
                f'Q{L - 44:.0f} {cy + 110:.0f} {L - 24:.0f} {cy + 70:.0f} Q{L - 40:.0f} {cy + 30:.0f} {L - 16:.0f} {cy - 20:.0f}Z" fill="{c}"/>')
    if style == 'bob':
        return f'<path d="M{L - 14:.0f} {cy - 10:.0f} Q{L - 18:.0f} {t - 22:.0f} 200 {t - 26:.0f} Q{R + 18:.0f} {t - 22:.0f} {R + 14:.0f} {cy - 10:.0f} L{R + 18:.0f} {cy + 62:.0f} Q200 {cy + 70:.0f} {L - 18:.0f} {cy + 62:.0f}Z" fill="{c}"/>'
    if style == 'ponytail':
        return f'<path d="M{R - 6:.0f} {t + 30:.0f} Q{R + 58:.0f} {t + 50:.0f} {R + 40:.0f} {cy + 90:.0f} Q{R + 30:.0f} {cy + 140:.0f} {R + 12:.0f} {cy + 160:.0f} Q{R + 24:.0f} {cy + 80:.0f} {R:.0f} {t + 70:.0f}Z" fill="{c}"/>'
    if style == 'braid':
        segs = ''.join(f'<ellipse cx="{R + 14 - i * 2:.0f}" cy="{cy + 10 + i * 26:.0f}" rx="13" ry="15" fill="{c}"/><path d="M{R + 4 - i * 2:.0f} {cy + 4 + i * 26:.0f} q10 8 20 0" stroke="{darker(c, .6)}" stroke-width="2" fill="none"/>' for i in range(6))
        return f'<path d="M{R - 8:.0f} {t + 40:.0f} Q{R + 30:.0f} {cy - 20:.0f} {R + 16:.0f} {cy + 4:.0f}" stroke="{c}" stroke-width="24" fill="none"/>' + segs
    if style in ('curly_long', 'curly_big'):
        pts = [(L - 6, t + 40), (L + 14, t + 6), (200 - 30, t - 14), (200 + 30, t - 14), (R - 14, t + 6), (R + 6, t + 40), (R + 20, cy), (R + 26, cy + 44), (R + 20, cy + 88), (L - 20, cy), (L - 26, cy + 44), (L - 20, cy + 88), (L, cy + 120), (R, cy + 120)]
        return ''.join(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="36" fill="{c}"/>' for x, y in pts)
    if style == 'bun':
        return f'<circle cx="200" cy="{t - 22:.0f}" r="30" fill="{c}"/><path d="M178 {t - 4:.0f} Q200 {t + 6:.0f} 222 {t - 4:.0f}" stroke="{darker(c, .6)}" stroke-width="3" fill="none"/>'
    if style == 'locs':
        return ''.join(f'<path d="M{x:.0f} {t + 30:.0f} q{(x - 200) * 0.14:.0f} 110 {(x - 200) * 0.22:.0f} 220" stroke="{c}" stroke-width="15" stroke-linecap="round" fill="none"/>' for x in range(int(L - 4), int(R + 8), 16))
    return ''


def hair_front(style, c, f):
    L, R, t, cy = f.L, f.R, f.top, f.cy
    hl = darker(c, 1.25) if c not in (HAIR['white'],) else '#ffffff'
    sheen = f'<path d="M{200 - f.fw * .5:.0f} {t + 8:.0f} Q200 {t - 4:.0f} {200 + f.fw * .5:.0f} {t + 8:.0f}" stroke="{hl}" stroke-opacity=".25" stroke-width="4" fill="none"/>'
    # Calotte avec tempes et pattes jusqu'au niveau des oreilles
    cap = (f'M{L - 3:.0f} {cy - 2:.0f} Q{L - 8:.0f} {t - 10:.0f} 200 {t - 14:.0f} Q{R + 8:.0f} {t - 10:.0f} {R + 3:.0f} {cy - 2:.0f} '
           f'L{R - 4:.0f} {cy - 2:.0f} Q{R - 6:.0f} {t + 40:.0f} {R - 22:.0f} {t + 28:.0f} Q200 {t + 18:.0f} {L + 22:.0f} {t + 28:.0f} Q{L + 6:.0f} {t + 40:.0f} {L + 4:.0f} {cy - 2:.0f}Z')
    if style == 'short':
        return f'<path d="{cap}" fill="{c}"/>' + sheen
    if style == 'buzz':
        thin = (f'M{L - 1:.0f} {cy - 10:.0f} Q{L - 4:.0f} {t - 4:.0f} 200 {t - 7:.0f} Q{R + 4:.0f} {t - 4:.0f} {R + 1:.0f} {cy - 10:.0f} '
                f'L{R - 4:.0f} {cy - 10:.0f} Q{R - 6:.0f} {t + 30:.0f} {R - 20:.0f} {t + 20:.0f} Q200 {t + 12:.0f} {L + 20:.0f} {t + 20:.0f} Q{L + 6:.0f} {t + 30:.0f} {L + 4:.0f} {cy - 10:.0f}Z')
        return f'<path d="{thin}" fill="{c}" opacity=".9"/>'
    if style == 'messy':
        spikes = ''.join(f'<path d="M{x - 12:.0f} {t + 24:.0f} L{x + 2:.0f} {t + 44 + (i % 2) * 8:.0f} L{x + 12:.0f} {t + 22:.0f}Z" fill="{c}"/>' for i, x in enumerate(range(int(L + 22), int(R - 14), 20)))
        return f'<path d="{cap}" fill="{c}"/>' + spikes + sheen
    if style == 'side':
        sweep = f'<path d="M{L + 4:.0f} {t + 40:.0f} Q{L + 30:.0f} {t + 4:.0f} {R - 6:.0f} {t + 34:.0f} Q{R - 30:.0f} {t + 20:.0f} {L + 4:.0f} {t + 54:.0f}Z" fill="{c}"/>'
        return f'<path d="{cap}" fill="{c}"/>' + sweep + sheen
    if style in ('long', 'wavy', 'bob'):
        curtain = (f'<path d="M{L - 4:.0f} {cy + 30:.0f} Q{L - 10:.0f} {t - 12:.0f} 200 {t - 16:.0f} Q{R + 10:.0f} {t - 12:.0f} {R + 4:.0f} {cy + 30:.0f} '
                   f'Q{R - 4:.0f} {t + 40:.0f} {200 + 18:.0f} {t + 22:.0f} Q200 {t + 34:.0f} {200 - 10:.0f} {t + 20:.0f} Q{L + 4:.0f} {t + 40:.0f} {L - 4:.0f} {cy + 30:.0f}Z" fill="{c}"/>')
        return curtain + sheen
    if style in ('ponytail', 'braid', 'bun', 'slick'):
        slick = (f'M{L - 2:.0f} {cy - 8:.0f} Q{L - 6:.0f} {t - 8:.0f} 200 {t - 12:.0f} Q{R + 6:.0f} {t - 8:.0f} {R + 2:.0f} {cy - 8:.0f} '
                 f'L{R - 4:.0f} {cy - 8:.0f} Q{R - 8:.0f} {t + 24:.0f} 200 {t + 16:.0f} Q{L + 8:.0f} {t + 24:.0f} {L + 4:.0f} {cy - 8:.0f}Z')
        lines = ''.join(f'<path d="M{200 + d:.0f} {t + 14:.0f} Q{200 + d * 1.6:.0f} {t - 2:.0f} {200 + d * 2.4:.0f} {t + 10:.0f}" stroke="{darker(c, .7)}" stroke-width="2" fill="none" opacity=".6"/>' for d in (-24, -8, 8, 24))
        return f'<path d="{slick}" fill="{c}"/>' + lines + sheen
    if style in ('curly', 'curly_long', 'curly_big'):
        pts = [(L + 6, t + 34), (L + 18, t + 6), (200 - 26, t - 8), (200, t - 12), (200 + 26, t - 8), (R - 18, t + 6), (R - 6, t + 34), (L - 2, cy - 14), (R + 2, cy - 14)]
        return ''.join(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="22" fill="{c}"/>' for x, y in pts)
    if style == 'undercut':
        shaved = f'<path d="{cap}" fill="{c}" opacity=".3"/>'
        top = (f'<path d="M{L + 14:.0f} {t + 40:.0f} Q{L + 2:.0f} {t - 26:.0f} {200 + 10:.0f} {t - 30:.0f} Q{R + 26:.0f} {t - 24:.0f} {R + 12:.0f} {t + 40:.0f} '
               f'Q{R + 18:.0f} {cy + 10:.0f} {R + 2:.0f} {cy + 40:.0f} Q{R - 10:.0f} {cy - 10:.0f} {R - 14:.0f} {t + 40:.0f} Q{200 + 20:.0f} {t + 10:.0f} {200 - 20:.0f} {t + 30:.0f} Q{L + 26:.0f} {t + 30:.0f} {L + 14:.0f} {t + 40:.0f}Z" fill="{c}"/>')
        return shaved + top + sheen
    if style == 'receding':
        return (f'<path d="M{L - 3:.0f} {cy - 2:.0f} Q{L - 6:.0f} {t + 30:.0f} {L + 16:.0f} {t + 22:.0f} L{L + 18:.0f} {t + 40:.0f} Q{L + 6:.0f} {t + 50:.0f} {L + 4:.0f} {cy - 2:.0f}Z" fill="{c}"/>'
                f'<path d="M{R + 3:.0f} {cy - 2:.0f} Q{R + 6:.0f} {t + 30:.0f} {R - 16:.0f} {t + 22:.0f} L{R - 18:.0f} {t + 40:.0f} Q{R - 6:.0f} {t + 50:.0f} {R - 4:.0f} {cy - 2:.0f}Z" fill="{c}"/>')
    if style == 'locs':
        return f'<path d="{cap}" fill="{c}"/>' + ''.join(f'<path d="M{x:.0f} {t + 26:.0f} v26" stroke="{c}" stroke-width="12" stroke-linecap="round"/>' for x in range(int(L + 20), int(R - 10), 18))
    return ''


def hair_strands(style, c, f):
    if style in ('bald', 'buzz', 'curly', 'curly_long', 'curly_big', 'locs', 'receding'):
        return ''
    L, R, t, cy = f.L, f.R, f.top, f.cy
    dk, lt = darker(c, .62), ('#ffffff' if c == HAIR['white'] else darker(c, 1.45))
    out = []
    for i, x in enumerate(range(int(L + 14), int(R - 8), 13)):
        d = (x - 200) / f.fw
        out.append(f'<path d="M{200 + d * 14:.0f} {t - 8:.0f} Q{x:.0f} {t + 2:.0f} {x + d * 10:.0f} {t + 22:.0f}" stroke="{dk if i % 2 else lt}" stroke-opacity="{.35 if i % 2 else .18}" stroke-width="1.6" fill="none"/>')
    if style in ('long', 'wavy', 'bob'):
        for side in (-1, 1):
            for k in range(3):
                x = 200 + side * (f.fw + 4 + k * 6)
                out.append(f'<path d="M{x:.0f} {cy - 30:.0f} Q{x + side * 6:.0f} {cy + 40:.0f} {x + side * 2:.0f} {cy + (60 if style == "bob" else 120):.0f}" stroke="{dk}" stroke-opacity=".3" stroke-width="1.6" fill="none"/>')
    return ''.join(out)


def clothes(kind, col, acc, child=False):
    sx = 'translate(200 -30) scale(.88 1) translate(-200 0)' if child else 'translate(0 -20)'
    base = f'<path d="M36 520 Q48 344 146 318 L176 300 H224 L254 318 Q352 344 364 520Z" fill="{col}"/>'
    extra = {
        'tee': f'<path d="M172 300 Q200 326 228 300" fill="none" stroke="{acc}" stroke-width="4"/>',
        'jacket': f'<path d="M176 300 L200 368 L224 300" fill="#0b0f18" opacity=".55"/><path d="M146 318 L188 420 M254 318 L212 420" stroke="{acc}" stroke-width="5" opacity=".7"/>',
        'hoodie': f'<path d="M118 334 Q200 292 282 334 Q250 364 200 366 Q150 364 118 334Z" fill="{acc}" opacity=".85"/><path d="M186 366 v50 M214 366 v50" stroke="#e8e2d8" stroke-width="3"/>',
        'shirt': f'<path d="M176 300 L200 346 L224 300 L216 324 L200 354 L184 324Z" fill="#ece6da"/>',
        'scarf': f'<path d="M150 310 Q200 352 250 310 L262 338 Q200 384 138 338Z" fill="{acc}"/><path d="M228 352 l12 70 l-22 4z" fill="{acc}"/>',
        'uniform': f'<path d="M176 300 L200 334 L224 300" fill="#0b0f18" opacity=".6"/><rect x="106" y="332" width="44" height="12" rx="3" fill="{acc}"/><rect x="250" y="332" width="44" height="12" rx="3" fill="{acc}"/><circle cx="200" cy="394" r="5" fill="{acc}"/><circle cx="200" cy="434" r="5" fill="{acc}"/>',
        'armor': f'<path d="M66 416 Q86 334 158 322 L200 344 L242 322 Q314 334 334 416 Q302 396 270 400 L200 374 L130 400 Q98 396 66 416Z" fill="{acc}"/><path d="M130 400 L200 374 L270 400" stroke="#000" stroke-opacity=".35" stroke-width="3" fill="none"/>',
        'cloak': f'<path d="M150 322 Q200 352 250 322" stroke="{acc}" stroke-width="6" fill="none"/><circle cx="200" cy="344" r="9" fill="{acc}"/>',
        'robe': f'<path d="M176 300 L200 520 L224 300" fill="{acc}" opacity=".55"/><path d="M146 318 Q200 392 254 318" stroke="{acc}" stroke-width="4" fill="none"/>',
        'overalls': f'<path d="M150 376 H250 V520 H150Z" fill="{acc}"/><path d="M150 376 L136 324 M250 376 L264 324" stroke="{acc}" stroke-width="12"/><circle cx="160" cy="388" r="5" fill="#ccc"/><circle cx="240" cy="388" r="5" fill="#ccc"/>',
        'labcoat': f'<path d="M146 318 L186 520 H36 Q48 344 146 318Z M254 318 L214 520 H364 Q352 344 254 318Z" fill="#e8ebee"/><path d="M176 300 L200 346 L224 300" fill="#2b3440"/>',
        'collar_gold': f'<path d="M140 322 Q200 374 260 322 L268 342 Q200 396 132 342Z" fill="{acc}"/>',
        'vest': f'<path d="M146 318 L186 520 H118 Q108 396 146 318Z M254 318 L214 520 H282 Q292 396 254 318Z" fill="{acc}"/>',
    }.get(kind, '')
    if kind == 'cloak':
        base = f'<path d="M36 520 Q56 324 200 310 Q344 324 364 520Z" fill="{col}"/>'
    return f'<g transform="{sx}">{base}{extra}</g>'


def build(p, tone, book_label):
    f = Face(p)
    skin, shade = SKIN[p.get('skin', 'm2')]
    dark_skin = p.get('skin', 'm2')[0] == 'd'
    hc = HAIR.get(p.get('hair_color', 'dark'), p.get('hair_color', '#2a1f1c'))
    hs = p.get('hair', 'short')
    age = f.age
    child = age == 'child'
    covered = bool(p.get('headscarf') or p.get('headwrap'))
    hooded = bool(p.get('hood'))
    cx, cy = f.cx, f.cy
    out = []

    # Capuche (arrière)
    if hooded:
        out.append(f'<path d="M{f.L - 40:.0f} 330 Q{f.L - 46:.0f} {f.top - 40:.0f} 200 {f.top - 54:.0f} Q{f.R + 46:.0f} {f.top - 40:.0f} {f.R + 40:.0f} 330Z" fill="{p["hood"]}"/>')
    if not covered and not hooded:
        out.append(hair_back(hs, hc, f))
    out.append(clothes(p.get('clothes', 'tee'), p.get('col', '#3d5149'), p.get('acc', '#c9a76a'), child))
    sh = -30 if child else -20
    body = 'M36 520 Q48 344 146 318 L176 300 H224 L254 318 Q352 344 364 520Z'
    out.append(f'<clipPath id="bodyclip"><path d="{body}" transform="translate(0 {sh})"/></clipPath>'
               f'<g clip-path="url(#bodyclip)"><g transform="translate(0 {sh})" fill="none" stroke-linecap="round">'
               f'<path d="M100 390 Q120 450 112 530 M300 390 Q282 460 292 530 M150 430 Q160 480 150 530" stroke="#000" stroke-opacity=".16" stroke-width="7" filter="url(#soft)"/>'
               f'<path d="M56 470 Q76 360 150 326" stroke="#fff" stroke-opacity=".10" stroke-width="12" filter="url(#soft)"/>'
               f'<path d="M262 330 Q340 360 356 470" stroke="#000" stroke-opacity=".25" stroke-width="22" filter="url(#soft)"/></g></g>')

    # Cou
    nw = 20 if child else (26 if p.get('jaw') == 'square' else 23)
    out.append(f'<path d="M{cx - nw} {f.chin - 34:.0f} H{cx + nw} V{276 if child else 284} Q{cx} {290 if child else 298} {cx - nw} {276 if child else 284}Z" fill="{shade}"/>')
    out.append(f'<path d="M{cx - nw} {f.chin - 6:.0f} Q{cx} {f.chin + 14:.0f} {cx + nw} {f.chin - 6:.0f}" fill="#000" opacity=".18"/>')
    # Oreilles
    ey = f.eye_y + 6
    for side in (-1, 1):
        x = cx + side * (f.fw - 2)
        out.append(f'<ellipse cx="{x:.0f}" cy="{ey:.0f}" rx="10" ry="17" fill="{shade}"/><path d="M{x + side * 2:.0f} {ey - 8:.0f} q{side * 4} 8 0 16" stroke="{darker(shade, .8)}" stroke-width="2" fill="none"/>')
    # Visage
    out.append(f'<path d="{f.outline()}" fill="url(#sk)"/>')
    out.append(f'<path d="{f.outline()}" fill="url(#rim)"/>')
    sd = darker(skin, .72)
    out.append(f'<g clip-path="url(#faceclip)">'
               f'<ellipse cx="{f.R - 4:.0f}" cy="{cy + 10:.0f}" rx="26" ry="{f.fh * .9:.0f}" fill="{sd}" opacity=".28" filter="url(#soft)"/>'
               f'<ellipse cx="{cx - f.fw * .45:.0f}" cy="{f.eye_y + 30:.0f}" rx="20" ry="14" fill="#fff" opacity=".09" filter="url(#soft)"/>'
               f'<ellipse cx="{cx}" cy="{f.top + 26:.0f}" rx="{f.fw * .8:.0f}" ry="18" fill="#000" opacity=".16" filter="url(#soft)"/>'
               f'<ellipse cx="{cx - f.eye_dx:.0f}" cy="{f.eye_y + f.eye_h + 4:.0f}" rx="{f.eye_w + 2:.0f}" ry="5" fill="{sd}" opacity=".22" filter="url(#soft)"/>'
               f'<ellipse cx="{cx + f.eye_dx:.0f}" cy="{f.eye_y + f.eye_h + 4:.0f}" rx="{f.eye_w + 2:.0f}" ry="5" fill="{sd}" opacity=".28" filter="url(#soft)"/>'
               f'<ellipse cx="{cx}" cy="{f.chin - 6:.0f}" rx="{f.fw * .5:.0f}" ry="10" fill="{sd}" opacity=".25" filter="url(#soft)"/>'
               f'</g>')
    blush = 0.04 if dark_skin else (0.06 if age in ('mature', 'elder') else 0.10)
    out.append(f'<ellipse cx="{cx - 34}" cy="{ey + 26:.0f}" rx="15" ry="8" fill="#c0504a" opacity="{blush}"/><ellipse cx="{cx + 34}" cy="{ey + 26:.0f}" rx="15" ry="8" fill="#c0504a" opacity="{blush}"/>')
    if p.get('earrings'):
        for side in (-1, 1):
            out.append(f'<circle cx="{cx + side * (f.fw - 2):.0f}" cy="{ey + 18:.0f}" r="4.5" fill="{p["earrings"]}"/>')
    if p.get('freckles'):
        out.append(''.join(f'<circle cx="{cx + dx}" cy="{ey + dy:.0f}" r="1.5" fill="{darker(skin, .75)}"/>' for dx, dy in [(-38, 18), (-30, 22), (-22, 18), (22, 18), (30, 22), (38, 18), (-6, 14), (6, 14)]))

    # Rides
    if age in ('mature', 'elder'):
        o = .55 if age == 'elder' else .3
        w = darker(skin, .78)
        out.append(f'<g stroke="{w}" stroke-width="2" fill="none" opacity="{o}" stroke-linecap="round">'
                   f'<path d="M{cx - 30} {f.top + 34:.0f} q30 -7 60 0"/>'
                   f'<path d="M{cx - f.eye_dx - f.eye_w - 4:.0f} {f.eye_y + 2:.0f} l-7 -3 M{cx - f.eye_dx - f.eye_w - 4:.0f} {f.eye_y + 6:.0f} l-7 3 M{cx + f.eye_dx + f.eye_w + 4:.0f} {f.eye_y + 2:.0f} l7 -3 M{cx + f.eye_dx + f.eye_w + 4:.0f} {f.eye_y + 6:.0f} l7 3"/>'
                   f'<path d="M{cx - f.nose_w - 4:.0f} {f.eye_y + f.nose_len + 2:.0f} q-8 18 -2 30 M{cx + f.nose_w + 4:.0f} {f.eye_y + f.nose_len + 2:.0f} q8 18 2 30"/>'
                   + (f'<path d="M{cx - 26} {f.top + 46:.0f} q26 -6 52 0"/><path d="M{cx - 20} {f.eye_y + 14:.0f} q-8 4 -16 2 M{cx + 20} {f.eye_y + 14:.0f} q8 4 16 2"/>' if age == 'elder' else '') + '</g>')

    # Yeux
    ec = p.get('eye', '#2a1d18')
    blind = p.get('blind')
    for side in (-1, 1):
        x = cx + side * f.eye_dx
        y = f.eye_y
        w, h = f.eye_w, f.eye_h
        out.append(f'<path d="M{x - w:.1f} {y:.1f} Q{x:.1f} {y - h * 1.5:.1f} {x + w:.1f} {y:.1f} Q{x:.1f} {y + h * 1.25:.1f} {x - w:.1f} {y:.1f}Z" fill="#f2ece4"/>')
        ir = h * 0.95
        if blind:
            out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{ir:.1f}" fill="#c9ced3" opacity=".9"/>')
        else:
            out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{ir:.1f}" fill="{ec}" stroke="{darker(ec, .55)}" stroke-width="1"/><circle cx="{x - ir * .25:.1f}" cy="{y + ir * .3:.1f}" r="{ir * .45:.1f}" fill="#fff" opacity=".12"/><circle cx="{x:.1f}" cy="{y:.1f}" r="{ir * .48:.1f}" fill="#0d0b0c"/><circle cx="{x + ir * .35:.1f}" cy="{y - ir * .35:.1f}" r="1.7" fill="#fff"/>')
        out.append(f'<path d="M{x - w - 1:.1f} {y:.1f} Q{x:.1f} {y - h * 1.5:.1f} {x + w + 1:.1f} {y:.1f}" stroke="#000" stroke-opacity=".25" stroke-width="5" fill="none" filter="url(#soft)"/>')
        out.append(f'<path d="M{x - w - 1:.1f} {y + .5:.1f} Q{x:.1f} {y - h * 1.6:.1f} {x + w + 1:.1f} {y:.1f}" stroke="#1d1515" stroke-width="2.6" fill="none" stroke-linecap="round"/>')
        if p.get('lashes', hs in ('long', 'wavy', 'bob', 'ponytail', 'braid', 'bun', 'curly_long') or bool(p.get('headscarf') or p.get('headwrap'))):
            lx = x + side * w
            out.append(f'<path d="M{lx:.1f} {y - .5:.1f} l{side * 4:.1f} -3" stroke="#1d1515" stroke-width="2.2" stroke-linecap="round"/>')
        out.append(f'<path d="M{x - w * .7:.1f} {y + h * .9:.1f} Q{x:.1f} {y + h * 1.35:.1f} {x + w * .7:.1f} {y + h * .9:.1f}" stroke="{darker(skin, .7)}" stroke-width="1.4" fill="none" opacity=".6"/>')
    # Sourcils
    bc = darker(hc, .8) if hc not in (HAIR['white'], HAIR['grey']) else hc
    if covered and hc in (HAIR['white'],):
        bc = HAIR['grey']
    for side in (-1, 1):
        x0 = cx + side * (f.eye_dx - f.eye_w - 2)
        x1 = cx + side * (f.eye_dx + f.eye_w + 3)
        yb = f.eye_y - f.brow_gap
        out.append(f'<path d="M{x0:.1f} {yb + 1:.1f} Q{(x0 + x1) / 2:.1f} {yb - 4 - f.brow_tilt:.1f} {x1:.1f} {yb + 2 + f.brow_tilt * .4:.1f}" stroke="{bc}" stroke-width="{f.brow_w + (1 if p.get("thick_brow") else 0):.1f}" fill="none" stroke-linecap="round"/>')
    # Nez
    nt, nb = f.eye_y + 4, f.eye_y + f.nose_len
    out.append(f'<path d="M{cx - 2} {nt:.0f} Q{cx - 4} {nb - 8:.0f} {cx - f.nose_w / 2:.1f} {nb - 2:.0f} Q{cx} {nb + 4:.0f} {cx + f.nose_w / 2:.1f} {nb - 2:.0f}" stroke="{darker(skin, .72)}" stroke-width="2.6" fill="none" stroke-linecap="round"/>')
    out.append(f'<path d="M{cx + 3} {nt + 6:.0f} Q{cx + 4} {nb - 10:.0f} {cx + 3} {nb - 6:.0f}" stroke="#fff" stroke-opacity=".14" stroke-width="3" fill="none" stroke-linecap="round"/>')
    # Bouche
    my = nb + (13 if child else 17)
    mw = f.mouth_w
    lipc = p.get('lip', darker(skin, .62))
    mouth = p.get('mouth', 'neutral')
    curve = {'smile': 9, 'stern': -1, 'neutral': 3}.get(mouth, 3)
    out.append(f'<path d="M{cx - mw * .85:.1f} {my - .5:.1f} Q{cx - mw * .4:.1f} {my - 5:.1f} {cx} {my - 2.5:.1f} Q{cx + mw * .4:.1f} {my - 5:.1f} {cx + mw * .85:.1f} {my - .5:.1f} Q{cx} {my + curve * .6:.1f} {cx - mw * .85:.1f} {my - .5:.1f}Z" fill="{lipc}" opacity=".55"/>')
    out.append(f'<path d="M{cx - mw:.1f} {my:.1f} Q{cx} {my + curve:.1f} {cx + mw:.1f} {my:.1f}" stroke="{darker(lipc, .7)}" stroke-width="2.6" fill="none" stroke-linecap="round"/>')
    out.append(f'<path d="M{cx - mw * .3:.1f} {my + 4 + max(curve, 0) * .55:.1f} Q{cx} {my + 6 + max(curve, 0) * .6:.1f} {cx + mw * .3:.1f} {my + 4 + max(curve, 0) * .55:.1f}" stroke="#fff" stroke-opacity=".18" stroke-width="2" fill="none" stroke-linecap="round"/>')
    out.append(f'<path d="M{cx - mw * .6:.1f} {my + 3 + max(curve, 0) * .45:.1f} Q{cx} {my + 3 + f.lip + max(curve, 0) * .6:.1f} {cx + mw * .6:.1f} {my + 3 + max(curve, 0) * .45:.1f}" stroke="{lipc}" stroke-width="{f.lip:.1f}" fill="none" stroke-linecap="round" opacity=".45"/>')

    # Barbe
    if p.get('beard'):
        bcol = HAIR.get(p.get('beard_color', p.get('hair_color', 'dark')), hc)
        jw = f.fw * f.jaw
        lower = (f'M{cx - f.fw + 2:.0f} {cy + 4:.0f} C{cx - f.fw + 2:.0f} {cy + f.fh * .42:.0f} {cx - jw:.0f} {f.chin - 10:.0f} {cx} {f.chin + (10 if p["beard"] == "full" else 0):.0f} '
                 f'C{cx + jw:.0f} {f.chin - 10:.0f} {cx + f.fw - 2:.0f} {cy + f.fh * .42:.0f} {cx + f.fw - 2:.0f} {cy + 4:.0f} '
                 f'Q{cx + f.fw - 16:.0f} {my - 14:.0f} {cx + mw + 6:.0f} {my - 10:.0f} Q{cx} {my - 18:.0f} {cx - mw - 6:.0f} {my - 10:.0f} Q{cx - f.fw + 16:.0f} {my - 14:.0f} {cx - f.fw + 2:.0f} {cy + 4:.0f}Z')
        if p['beard'] == 'full':
            out.append(f'<path d="{lower}" fill="{bcol}"/><path d="M{cx - mw:.1f} {my + 1:.1f} Q{cx} {my + 8:.1f} {cx + mw:.1f} {my + 1:.1f}" stroke="{darker(skin, .5)}" stroke-width="4" fill="none" stroke-linecap="round"/>')
        elif p['beard'] == 'stubble':
            out.append(f'<path d="{lower}" fill="{bcol}" opacity=".28"/>')
        elif p['beard'] == 'goatee':
            out.append(f'<path d="M{cx - mw - 2:.0f} {my - 7:.0f} Q{cx} {my - 13:.0f} {cx + mw + 2:.0f} {my - 7:.0f}" stroke="{bcol}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M{cx - 10} {my + 8:.0f} Q{cx} {f.chin + 6:.0f} {cx + 10} {my + 8:.0f}Z" fill="{bcol}"/>')
    if p.get('scar'):
        x = cx + f.eye_dx + 4
        out.append(f'<path d="M{x - 6:.0f} {f.eye_y - 26:.0f} L{x + 8:.0f} {f.eye_y + 24:.0f}" stroke="{darker(skin, .7)}" stroke-width="3" opacity=".7" stroke-linecap="round"/><path d="M{x - 5:.0f} {f.eye_y - 25:.0f} L{x + 9:.0f} {f.eye_y + 23:.0f}" stroke="#f1d2c4" stroke-width="1.2" opacity=".55"/>')
    if p.get('glasses'):
        gc = p['glasses']
        for side in (-1, 1):
            x = cx + side * f.eye_dx
            out.append(f'<rect x="{x - 19:.1f}" y="{f.eye_y - 13:.1f}" width="38" height="26" rx="8" fill="#fff" fill-opacity=".07" stroke="{gc}" stroke-width="3.2"/>')
        out.append(f'<path d="M{cx - f.eye_dx + 19:.1f} {f.eye_y - 2:.1f} Q{cx} {f.eye_y - 8:.1f} {cx + f.eye_dx - 19:.1f} {f.eye_y - 2:.1f} M{cx - f.eye_dx - 19:.1f} {f.eye_y - 4:.1f} L{f.L - 2:.1f} {f.eye_y - 6:.1f} M{cx + f.eye_dx + 19:.1f} {f.eye_y - 4:.1f} L{f.R + 2:.1f} {f.eye_y - 6:.1f}" stroke="{gc}" stroke-width="2.6" fill="none"/>')

    # Cheveux (devant) ou couvre-chef
    if p.get('headscarf'):
        c = p['headscarf']
        out.append(f'<path d="M{f.L - 14:.0f} 300 Q{f.L - 22:.0f} {f.top - 30:.0f} 200 {f.top - 34:.0f} Q{f.R + 22:.0f} {f.top - 30:.0f} {f.R + 14:.0f} 300 '
                   f'L{cx + 36:.0f} 300 Q{f.R - 4:.0f} {f.chin - 20:.0f} {f.R - 6:.0f} {cy - 10:.0f} Q{f.R - 8:.0f} {f.top + 8:.0f} 200 {f.top + 4:.0f} Q{f.L + 8:.0f} {f.top + 8:.0f} {f.L + 6:.0f} {cy - 10:.0f} Q{f.L + 4:.0f} {f.chin - 20:.0f} {cx - 36:.0f} 300Z" fill="{c}"/>'
                   f'<path d="M{f.L + 6:.0f} {cy - 10:.0f} Q{f.L + 8:.0f} {f.top + 8:.0f} 200 {f.top + 4:.0f} Q{f.R - 8:.0f} {f.top + 8:.0f} {f.R - 6:.0f} {cy - 10:.0f}" stroke="{darker(c, .7)}" stroke-width="3" fill="none"/>')
    elif p.get('headwrap'):
        c = p['headwrap']
        out.append(f'<path d="M{f.L - 6:.0f} {cy - 14:.0f} Q{f.L - 16:.0f} {f.top - 70:.0f} 200 {f.top - 78:.0f} Q{f.R + 16:.0f} {f.top - 70:.0f} {f.R + 6:.0f} {cy - 14:.0f} Q{f.R - 6:.0f} {f.top + 22:.0f} 200 {f.top + 16:.0f} Q{f.L + 6:.0f} {f.top + 22:.0f} {f.L - 6:.0f} {cy - 14:.0f}Z" fill="{c}"/>'
                   f'<g stroke="{darker(c, .7)}" stroke-width="3" fill="none"><path d="M{f.L + 4:.0f} {f.top - 10:.0f} Q200 {f.top - 50:.0f} {f.R - 4:.0f} {f.top - 26:.0f}"/><path d="M{f.L + 14:.0f} {f.top - 40:.0f} Q200 {f.top - 76:.0f} {f.R - 10:.0f} {f.top + 2:.0f}"/></g>')
    elif not hooded:
        out.append(hair_front(hs, hc, f))
        out.append(hair_strands(hs, hc, f))
    else:
        out.append(hair_front('short' if hs not in ('bald',) else 'bald', hc, f))
    if hooded:
        c = p['hood']
        out.append(f'<path d="M{f.L - 40:.0f} 330 Q{f.L - 46:.0f} {f.top - 40:.0f} 200 {f.top - 54:.0f} Q{f.R + 46:.0f} {f.top - 40:.0f} {f.R + 40:.0f} 330 L{f.R + 8:.0f} 330 '
                   f'Q{f.R + 14:.0f} {cy:.0f} {f.R + 2:.0f} {f.top + 30:.0f} Q200 {f.top - 26:.0f} {f.L - 2:.0f} {f.top + 30:.0f} Q{f.L - 14:.0f} {cy:.0f} {f.L - 8:.0f} 330Z" fill="{c}"/>'
                   f'<path d="M{f.L - 8:.0f} 330 Q{f.L - 14:.0f} {cy:.0f} {f.L - 2:.0f} {f.top + 30:.0f} Q200 {f.top - 26:.0f} {f.R + 2:.0f} {f.top + 30:.0f} Q{f.R + 14:.0f} {cy:.0f} {f.R + 8:.0f} 330" stroke="#000" stroke-opacity=".35" stroke-width="5" fill="none"/>')
    if p.get('cap'):
        c = p['cap']
        out.append(f'<path d="M{f.L - 2:.0f} {f.top + 36:.0f} Q{f.L:.0f} {f.top - 26:.0f} 200 {f.top - 28:.0f} Q{f.R:.0f} {f.top - 26:.0f} {f.R + 2:.0f} {f.top + 36:.0f}Z" fill="{c}"/>'
                   f'<path d="M{f.L - 2:.0f} {f.top + 34:.0f} Q200 {f.top + 18:.0f} {f.R + 40:.0f} {f.top + 40:.0f} Q{f.R + 10:.0f} {f.top + 52:.0f} 200 {f.top + 44:.0f} Q{f.L + 20:.0f} {f.top + 44:.0f} {f.L - 2:.0f} {f.top + 34:.0f}Z" fill="{darker(c, .8)}"/>')
    if p.get('crown'):
        c = p['crown']
        t = f.top - 8
        out.append(f'<path d="M{cx - 62} {t + 20:.0f} L{cx - 50} {t - 24:.0f} L{cx - 30} {t + 6:.0f} L{cx - 14} {t - 40:.0f} L{cx} {t:.0f} L{cx + 14} {t - 40:.0f} L{cx + 30} {t + 6:.0f} L{cx + 50} {t - 24:.0f} L{cx + 62} {t + 20:.0f} Q{cx} {t + 6:.0f} {cx - 62} {t + 20:.0f}Z" fill="{c}" opacity=".95"/><circle cx="{cx}" cy="{t - 6:.0f}" r="5" fill="#e9f4f2"/>')
    if p.get('laurel'):
        lc = p['laurel']
        t = f.top + 14
        out.append(''.join(f'<ellipse cx="{cx + s * dx:.0f}" cy="{t + dy:.0f}" rx="11" ry="5" fill="{lc}" transform="rotate({s * r} {cx + s * dx:.0f} {t + dy:.0f})"/>' for s in (-1, 1) for dx, dy, r in [(64, 26, 60), (56, 6, 40), (42, -10, 25), (24, -18, 10)]))
    if p.get('necklace'):
        out.append(f'<path d="M{cx - 30} 278 Q{cx} 308 {cx + 30} 278" stroke="{p["necklace"]}" stroke-width="2.5" fill="none"/><circle cx="{cx}" cy="300" r="7" fill="{p["necklace"]}"/>')
    if p.get('camera'):
        out.append('<path d="M150 302 L170 392 M250 302 L230 392" stroke="#1a1a1a" stroke-width="5"/><rect x="164" y="384" width="72" height="46" rx="6" fill="#1e2126"/><circle cx="200" cy="407" r="15" fill="#3a4250" stroke="#9aa3ad" stroke-width="3"/>')

    clip = f'<clipPath id="faceclip"><path d="{f.outline()}"/></clipPath>'
    figure = ''.join(out)
    scale = 1.30 if child else 1.34
    name = p['name']
    rnd = random.Random(int(hashlib.md5(name.encode()).hexdigest()[:8], 16) + 7)
    bokeh = ''.join(f'<circle cx="{rnd.randint(0, 400)}" cy="{rnd.randint(0, 330)}" r="{rnd.randint(10, 42)}" fill="{tone[2] if rnd.random() < .6 else "#ffffff"}" opacity="{rnd.uniform(.05, .2):.2f}"/>' for _ in range(16))
    defs = (f'<defs><linearGradient id="bg" x2=".8" y2="1"><stop stop-color="{tone[0]}"/><stop offset="1" stop-color="{tone[1]}"/></linearGradient>'
            f'<radialGradient id="gl"><stop stop-color="{tone[2]}" stop-opacity=".28"/><stop offset="1" stop-color="{tone[2]}" stop-opacity="0"/></radialGradient>'
            f'<radialGradient id="vig" cx=".5" cy=".42" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>'
            f'<linearGradient id="sk" x1="0" x2="1"><stop offset=".25" stop-color="{skin}"/><stop offset="1" stop-color="{shade}"/></linearGradient>'
            f'<linearGradient id="rim" x1="0" x2="1"><stop offset="0" stop-color="{tone[2]}" stop-opacity=".18"/><stop offset=".12" stop-color="{tone[2]}" stop-opacity="0"/></linearGradient>'
            f'<filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>'
            f'<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>'
            f'<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .55 0"/></filter>'
            f'{clip}</defs>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" role="img" aria-label="Portrait illustré de {esc(name)} — {esc(book_label)}">{defs}'
            f'<rect width="400" height="500" fill="url(#bg)"/><g filter="url(#blur)">{bokeh}</g><circle cx="{p.get("glow_x", 290)}" cy="140" r="190" fill="url(#gl)"/>'
            f'<g transform="translate(200 {262 if child else 258}) scale({scale}) translate(-200 -200)">{figure}</g>'
            f'<rect width="400" height="500" fill="url(#vig)"/><rect width="400" height="500" filter="url(#grain)" opacity=".10" style="mix-blend-mode:overlay"/></svg>')


if __name__ == '__main__':
    spec = json.load(open(sys.argv[1], encoding='utf8'))
    out = sys.argv[2]
    os.makedirs(out, exist_ok=True)
    n = 0
    for book, info in spec.items():
        for p in info['people']:
            open(os.path.join(out, f"{book}-{p['id']}.svg"), 'w', encoding='utf8').write(build(p, info['tone'], info['label']))
            n += 1
    print(n, 'portraits')
