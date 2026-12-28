"""Carves the three levels, checks that they can be finished and writes src/maps.blood."""
from collections import deque
N = 32
class L:
    def __init__(s): s.g = [['#'] * N for _ in range(N)]
    def room(s, x0, y0, x1, y1, w='#'):
        for y in range(y0 - 1, y1 + 2):
            for x in range(x0 - 1, x1 + 2):
                if y0 <= y <= y1 and x0 <= x <= x1: s.g[y][x] = '.'
                elif s.g[y][x] == '#' and w != '#': s.g[y][x] = w
        return s
    def put(s, c, *ps):
        for x, y in ps:
            assert s.g[y][x] == '.', (c, x, y, s.g[y][x]); s.g[y][x] = c
        return s
    def cut(s, c, *ps):
        for x, y in ps:
            assert s.g[y][x] not in '.', (c, x, y, s.g[y][x]); s.g[y][x] = c
        return s

a = L()
a.room(2, 13, 6, 18).room(8, 15, 13, 16, 'W').room(15, 11, 23, 20, 'R').room(15, 2, 23, 8, 'T')
a.room(26, 12, 30, 18, 'W').room(14, 23, 22, 29, 'B').room(25, 23, 29, 29).room(2, 8, 5, 10)
a.cut('D', (7, 15), (14, 16), (24, 15), (18, 21)).cut('.', (18, 22), (19, 9), (25, 15)).cut('D', (19, 10))
a.cut('G', (23, 26)).cut('.', (24, 26)).cut('X', (30, 26)).cut('S', (4, 11)).cut('.', (4, 12))
a.put('P', (3, 16)).put('l', (4, 15), (11, 15), (17, 13), (21, 18), (19, 5), (28, 15), (18, 26), (27, 26), (3, 9))
a.put('c', (6, 13), (22, 12), (30, 12), (14, 29), (25, 23)).put('v', (18, 17), (21, 13), (17, 5), (27, 13), (20, 27))
a.put('v', (15, 24), (27, 28)).put('b', (22, 7), (15, 3), (29, 17), (21, 24)).put('o', (15, 11), (23, 20), (22, 11), (23, 2), (14, 28), (15, 29))
a.put('k', (19, 3)).put('M', (29, 14)).put('$', (30, 18), (2, 8), (5, 8), (22, 29), (15, 8)).put('j', (2, 10), (30, 13), (29, 23)).put('a', (12, 16), (16, 20), (23, 8))

b = L()
b.room(2, 2, 7, 7).room(9, 4, 13, 5, 'W').room(15, 2, 22, 9, 'T').room(25, 2, 30, 8, 'R').room(26, 11, 27, 17)
b.room(24, 19, 30, 24, 'B').room(2, 10, 9, 17, 'R').room(12, 12, 21, 20, 'T').room(2, 20, 9, 29, 'W').room(12, 23, 21, 29).room(24, 27, 30, 30)
b.cut('D', (8, 4), (14, 5), (23, 5), (5, 8), (26, 9), (18, 10), (10, 14), (5, 18), (26, 18), (22, 16)).cut('.', (24, 5), (5, 9), (26, 10), (18, 11), (11, 14), (5, 19), (23, 16), (24, 16), (25, 16))
b.cut('G', (17, 21)).cut('.', (17, 22)).cut('D', (22, 28)).cut('.', (23, 28)).cut('X', (31, 29)).cut('S', (31, 14) if False else (25, 13)).room(23, 12, 24, 14)
b.put('P', (3, 3)).put('l', (5, 5), (11, 5), (18, 5), (28, 5), (26, 14), (27, 21), (5, 14), (15, 15), (19, 17), (5, 25), (16, 26), (27, 29))
b.put('t', (19, 7), (6, 15), (17, 27)).put('v', (16, 3), (22, 3), (27, 4), (29, 7), (8, 11), (14, 18), (20, 13), (25, 23), (29, 20), (3, 27), (8, 22), (14, 28), (20, 24), (25, 29))
b.put('b', (21, 8), (30, 2), (27, 11), (3, 16), (12, 12), (21, 20), (28, 23), (6, 28), (19, 29))
b.put('o', (15, 9), (22, 9), (2, 10), (2, 17), (21, 12), (12, 20), (13, 20), (24, 19), (12, 29), (21, 23), (2, 20))
b.put('k', (3, 29)).put('c', (7, 7), (16, 8), (30, 8), (9, 17), (13, 12), (30, 24), (9, 29), (21, 29), (24, 30), (9, 10))
b.put('j', (7, 2), (29, 2), (30, 19), (12, 23), (24, 12)).put('a', (2, 7), (12, 4), (20, 2), (4, 11), (20, 20), (2, 24), (9, 20))
b.put('M', (28, 7)).put('$', (24, 14), (23, 12), (23, 14), (25, 2), (24, 24), (2, 29), (15, 2), (30, 27))

c = L()
c.room(13, 26, 18, 30).room(14, 21, 17, 23, 'W').room(3, 20, 10, 28, 'R').room(21, 20, 28, 28, 'T').room(6, 3, 25, 16, 'B')
c.cut('D', (15, 24), (16, 24)).cut('.', (15, 25), (16, 25)).cut('D', (12, 22), (19, 22)).cut('.', (11, 22), (20, 22), (13, 22), (18, 22)).cut('G', (15, 19), (16, 19))
c.cut('.', (15, 18), (16, 18), (15, 17), (16, 17), (15, 20), (16, 20))
for x, y in [(10, 6), (21, 6), (10, 13), (21, 13), (15, 9), (16, 9)]: c.g[y][x] = 'T'
c.cut('S', (2, 25)).cut('.', (1, 25), (1, 24), (1, 26))
c.put('P', (15, 29)).put('l', (15, 27), (16, 22), (6, 24), (25, 24), (8, 4), (23, 4), (8, 15), (23, 15), (13, 9), (18, 9), (1, 24))
c.put('C', (15, 5)).put('t', (6, 21), (26, 27)).put('v', (4, 27), (9, 25), (22, 21), (27, 22), (24, 25)).put('b', (4, 21), (22, 27), (7, 9), (24, 9))
c.put('k', (28, 28)).put('c', (13, 30), (18, 30), (10, 28), (3, 20), (28, 20), (21, 28), (6, 3), (25, 3), (6, 16), (25, 16), (13, 12), (18, 12), (14, 21), (17, 21))
c.put('j', (3, 28), (21, 20), (7, 16), (24, 16), (7, 3), (24, 3)).put('a', (13, 26), (18, 26), (10, 20), (28, 24), (12, 3), (19, 3)).put('M', (8, 23)).put('$', (1, 26), (1, 25) if False else (3, 24), (28, 26))
c.put('o', (4, 20), (22, 28), (28, 21), (9, 10), (22, 10), (12, 15), (19, 15))

def flood(g, start, blocked):
    seen = {start}; q = deque([start])
    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (x + dx, y + dy)
            if n not in seen and 0 <= n[0] < N and 0 <= n[1] < N and g[n[1]][n[0]] not in blocked:
                seen.add(n); q.append(n)
    return seen
for i, l in enumerate((a, b, c)):
    g = l.g; at = lambda ch: [(x, y) for y in range(N) for x in range(N) if g[y][x] == ch]
    p, = at('P'); walls = '#RWTBXS'
    before = flood(g, p, walls + 'Go'); k, = at('k'); after = flood(g, p, walls + 'o')
    assert k in before, 'key'
    goal = at('C') or [(x + d, y) for x, y in at('X') for d in (-1, 1) if 0 <= x + d < N and g[y][x + d] == '.']
    assert goal[0] in after and goal[0] not in before, ('exit', goal)
    full = flood(g, p, '#RWTBX')
    lost = [(x, y, g[y][x]) for y in range(N) for x in range(N) if g[y][x] not in '#RWTBX' and (x, y) not in full]
    assert not lost, lost
    for r in g: assert len(r) == N
    print(i + 1, {ch: len(at(ch)) for ch in 'vbtCocjaMk$S'}); print('\n'.join(''.join(r) for r in g))
out = '/// Level layouts, written by tools/maps.py. One byte per cell, 32 by 32.\nnamespace sg\n\npub const MAPS: [u8; 3072] = b"' + ''.join(''.join(r) for l in (a, b, c) for r in l.g) + '"\n'
open('src/maps.blood', 'w').write(out)
