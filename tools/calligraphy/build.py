"""Cuts each letter out of the calligraphy pieces.

art.json holds the strokes of each piece, letters.txt says where the letters are.
A stroke that holds several letters is split where one letter's line is nearer
than the next one's, measured along the ink. Writes the pieces the app loads.
Needs: pip install cairosvg opencv-python-headless numpy
"""
import hashlib, heapq, io, json, os, re, sys
import cairosvg, cv2, numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
S = 2  # pixels per unit


def read_letters():
    pieces, p = {}, None
    for n, line in enumerate(open(os.path.join(HERE, 'letters.txt'), encoding='utf-8'), 1):
        line = line.strip()
        if not line or line.startswith('# '):
            continue
        if line.startswith('## '):
            p = pieces[line[3:]] = {'words': [], 'letters': []}
        elif line.startswith('= '):
            p['words'].append(line[2:])
        else:
            char, rest = line.split(': ')
            parts = []
            for bit in rest.split(' | '):
                i, _, pts = bit.partition('@')
                lines = [[tuple(map(float, q.split(','))) for q in run.split()] for run in pts.split(' / ')] if pts else None
                parts.append((int(i), lines))
            p['letters'].append({'char': char, 'word': len(p['words']) - 1, 'parts': parts})
    for k, p in pieces.items():
        for w, word in enumerate(p['words']):
            got = ''.join(l['char'] for l in p['letters'] if l['word'] == w)
            assert got == word, (k, word, got)
    return pieces


def ink(q, w, h, x0, y0):
    m = ','.join(map(str, q['m']))
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w*S}" height="{h*S}" viewBox="{x0} {y0} {w} {h}">'
           f'<path d="{q["d"]}" transform="matrix({m})" fill-rule="{q["f"]}"/></svg>')
    im = Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode())))
    return np.array(im)[:, :, 3] > 40


def split(mask, seeds, x0, y0):
    """Label every inked pixel with the letter whose line is nearest along the ink."""
    lab = np.zeros(mask.shape, np.int32)
    dist = np.full(mask.shape, np.inf)
    heap = []
    for k, lines in enumerate(seeds, 1):
        c = np.zeros(mask.shape, np.uint8)
        for run in lines:
            pts = np.array([[(x - x0) * S, (y - y0) * S] for x, y in run], np.int32)
            cv2.polylines(c, [pts], False, 1, 3)
            if len(pts) == 1:
                cv2.circle(c, tuple(int(v) for v in pts[0]), 2, 1, -1)
        for y, x in zip(*np.nonzero(c.astype(bool) & mask)):
            if dist[y, x] > 0:
                dist[y, x] = 0; lab[y, x] = k; heap.append((0.0, int(y), int(x)))
    heapq.heapify(heap)
    H, W = mask.shape
    near = [(-1, 0, 1), (1, 0, 1), (0, -1, 1), (0, 1, 1), (-1, -1, 1.414), (-1, 1, 1.414), (1, -1, 1.414), (1, 1, 1.414)]
    while heap:
        d, y, x = heapq.heappop(heap)
        if d > dist[y, x]:
            continue
        for dy, dx, c in near:
            a, b = y + dy, x + dx
            if 0 <= a < H and 0 <= b < W and mask[a, b] and d + c < dist[a, b]:
                dist[a, b] = d + c; lab[a, b] = lab[y, x]; heapq.heappush(heap, (d + c, a, b))
    return lab


def outline(region, x0, y0):
    region = cv2.dilate(region.astype(np.uint8), np.ones((5, 5), np.uint8))
    found, _ = cv2.findContours(region, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    d = ''
    for c in found:
        if cv2.contourArea(c) < 30:
            continue
        c = cv2.approxPolyDP(c, 1.6, True)[:, 0, :]
        d += 'M' + 'L'.join(f'{x / S + x0:.0f} {y / S + y0:.0f}' for x, y in c) + 'Z'
    return d


def flat(d, m):
    """The same path with its transform worked in, to a tenth of a unit. The art only has M, L, C and Z."""
    a, b, c, e, tx, ty = m
    assert not re.sub(r'e-?\d+', '', d).strip('MLCZz0123456789.,- \n\t'), 'New path command'
    out = ''
    for cmd, rest in re.findall(r'([MLCZz])([^MLCZz]*)', d):
        n = [float(v) for v in re.findall(r'-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?', rest)]
        assert len(n) % 2 == 0
        out += cmd.upper() + ' '.join(f'{round(v, 1):g}' for x, y in zip(n[::2], n[1::2]) for v in (a * x + c * y + tx, b * x + e * y + ty))
    return out.replace(' -', '-')


def build(art, p, name):
    x0, y0, x1, y1 = art['box']
    x0, y0, w, h = x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20
    ps = art['ps']
    shared = {}
    for n, l in enumerate(p['letters']):
        for i, lines in l['parts']:
            shared.setdefault(i, []).append((n, lines))
    clips = {}
    for i, users in shared.items():
        if len(users) == 1:
            continue
        assert all(lines for _, lines in users), (name, i, 'whole stroke used twice')
        mask = ink(ps[i], w, h, x0, y0)
        lab = split(mask, [lines for _, lines in users], x0, y0)
        for k, (n, lines) in enumerate(users, 1):
            region = lab == k
            for run in lines:
                hit = sum(mask[min(max(int((y - y0) * S), 0), mask.shape[0] - 1), min(max(int((x - x0) * S), 0), mask.shape[1] - 1)] for x, y in run)
                if hit < len(run) * .5:
                    print(f'  {name} {p["letters"][n]["char"]} #{n}: only {hit}/{len(run)} points on stroke {i}')
            if not region.any():
                print(f'  {name} letter {n} EMPTY')
            clips[n, i] = outline(region, x0, y0)
    used = sorted(shared)
    keep = [i for i, q in enumerate(ps) if i in shared or not ((q['r'][2] - q['r'][0]) * (q['r'][3] - q['r'][1]) > .8 * w * h or i in art.get('skip', []))]
    at = {i: j for j, i in enumerate(keep)}
    paths = [[flat(ps[i]['d'], ps[i]['m']), int(ps[i]['f'] == 'evenodd'), int(i in shared)] for i in keep]
    letters = [{'c': l['char'], 'w': l['word'], 'p': [[at[i], clips[n, i]] if (n, i) in clips else [at[i]] for i, _ in l['parts']]} for n, l in enumerate(p['letters'])]
    return {'box': art['box'], 'words': p['words'], 'paths': paths, 'letters': letters}


MARKS = re.compile('[\u064b-\u0652\u0670]')

PAUSE = re.compile('[\u06d6-\u06ed]')

if __name__ == '__main__':
    # python3 build.py <folder> [id,id]   (the app reads docs/online/calligraphy)
    out = sys.argv[1]
    only = sys.argv[2].split(',') if len(sys.argv) > 2 else None
    os.makedirs(out, exist_ok=True)
    art = json.load(open(os.path.join(HERE, 'art.json')))
    info = json.load(open(os.path.join(HERE, 'pieces.json'), encoding='utf-8'))
    letters = read_letters()
    known = {q['id'] for q in info['pieces']}
    for run in info['runs']:
        assert set(run['ids']) <= known and len(run['ids']) == len(set(run['ids'])), run['from']
    index = []
    for q in info['pieces']:
        name, file = q['art'], os.path.join(out, q['id'] + '.json')
        assert [MARKS.sub('', w) for w in q['text'].split() if not PAUSE.fullmatch(w)] == letters[name]['words'], (q['id'], letters[name]['words'])
        if only and q['id'] not in only:
            r = json.load(open(file, encoding='utf-8'))
        else:
            r = build(art[name], letters[name], name)
        r = {'id': q['id'], 'v': '', 'kind': q['kind'], 'text': q['text'], 'en': q['en'], 'by': q['by'], 'url': q['url'],
             **({'verse': q['verse']} if 'verse' in q else {}), 'box': r['box'], 'paths': r['paths'], 'letters': r['letters']}
        r['v'] = hashlib.sha256(json.dumps(r, ensure_ascii=False).encode()).hexdigest()[:8]
        s = json.dumps(r, ensure_ascii=False, separators=(',', ':'))
        open(file, 'w', encoding='utf-8').write(s + '\n')
        index.append({'id': q['id'], 'v': r['v'], 'kind': q['kind'], 'letters': len(r['letters'])})
        print(q['id'], len(r['letters']), 'letters', len(s) // 1024, 'KB')
    open(os.path.join(out, 'index.json'), 'w', encoding='utf-8').write(json.dumps({'runs': info['runs'], 'pieces': index}, separators=(',', ':')) + '\n')
