"""Translates src/*.blood line by line into js/sangria.js, so both versions stay the same game.
Also writes src/state.blood: the bridge that hands a running game from one language to the other."""
import pathlib, re, sys
root = pathlib.Path(__file__).resolve().parent.parent
FILES = ['util', 'canvas', 'textures', 'sprites', 'maps', 'world', 'play', 'render', 'hud', 'audio']
TOK = re.compile(r'''(?P<ws>[ \t\r]+)|(?P<nl>\n)|(?P<com>//[^\n]*)|(?P<bstr>b"(?:\\.|[^"\\])*")|(?P<str>"(?:\\.|\$\{[^}]*\}|[^"\\])*")|(?P<chr>'(?:\\.|[^'\\])')|(?P<num>0x[0-9a-fA-F_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)|(?P<id>[A-Za-z_]\w*)|(?P<op>\.\.|=>|->|<<=|>>=|&&|\|\||==|!=|<=|>=|\+=|-=|\*=|/=|%=|\|=|&=|\^=|<<|>>|[-+*/%&|^!<>=(){}\[\],:;.@?])''')
INT = {'i32', 'u32', 'u64', 'u8', 'i64'}
ARR = {'f32': 'Float32Array', 'u32': 'Uint32Array', 'i32': 'Int32Array', 'u8': 'Uint8Array', 'bool': 'Uint8Array'}

def lex(src):
    out, i, nl = [], 0, True
    while i < len(src):
        m = TOK.match(src, i)
        if not m: raise SyntaxError(src[i:i + 40])
        i, k = m.end(), m.lastgroup
        if k == 'nl': nl = True; continue
        if k == 'ws': continue
        out.append((k, m.group(), nl)); nl = False
    return out + [('end', '', True)]

STRUCT, FN, CONST, METHODS = {}, {}, {}, {}

class E:  # An expression: JavaScript text, Blood type, binding strength, and whether it is a raw 32-bit pattern.
    def __init__(s, t, ty, p=20, raw=False, lit=None): s.t, s.ty, s.p, s.raw, s.lit = t, ty, p, raw, lit
    def at(s, p): return s.t if s.p >= p else f'({s.t})'
    def val(s): return E(f'{s.at(10)} >>> 0', s.ty, 10) if s.raw else s

PREC = {'||': 1, '&&': 2, '|': 6, '^': 7, '&': 8, '==': 4, '!=': 4, '<': 5, '>': 5, '<=': 5, '>=': 5, '<<': 10, '>>': 10, '+': 11, '-': 11, '*': 12, '/': 12, '%': 12}
BP = {'||': 1, '&&': 2, '==': 3, '!=': 3, '<': 3, '>': 3, '<=': 3, '>=': 3, '|': 4, '^': 5, '&': 6, '<<': 7, '>>': 7, '+': 8, '-': 8, '*': 9, '/': 9, '%': 9}

class P:
    def __init__(s, src): s.k, s.i, s.scope = lex(src), 0, [{}]
    def skipc(s):
        while s.k[s.i][0] == 'com': s.i += 1
    @property
    def tok(s): s.skipc(); return s.k[s.i]
    def peek(s, n=1):
        j, c = s.i, 0
        while True:
            if s.k[j][0] != 'com':
                if c == n: return s.k[j]
                c += 1
            j += 1
    def next(s): t = s.tok; s.i += 1; return t
    def eat(s, v):
        if s.tok[1] == v and s.tok[0] in ('op', 'id'): s.i += 1; return True
        return False
    def need(s, v):
        t = s.next()
        if t[1] != v: raise SyntaxError(f'wanted {v} got {t} near {" ".join(x[1] for x in s.k[max(0, s.i - 12):s.i + 8])}')
    def comments(s):
        r = []
        while s.k[s.i][0] == 'com': r.append('// ' + s.k[s.i][1].lstrip('/').strip()); s.i += 1
        return r
    def type(s):
        if s.eat('('):
            t = [s.type()]
            while s.eat(','): t.append(s.type())
            s.need(')'); return ('tuple', t)
        if s.eat('['):
            t = s.type()
            if s.eat(';'): s.next()
            s.need(']'); return ('arr', t)
        n = s.next()[1]
        if s.eat('<'): t = s.type(); s.need('>'); return ('vec', t)
        return n
    def look(s, n):
        for d in reversed(s.scope):
            if n in d: return d[n]
        return CONST.get(n)
    # ---- expressions ----
    def expr(s, bp=0):
        a = s.unary()
        while True:
            t = s.tok
            if t[0] != 'op' or t[1] not in BP or BP[t[1]] <= bp or (t[2] and t[1] in '-'): return a
            s.next(); b = s.expr(BP[t[1]]); a = s.binary(t[1], a, b)
    def binary(s, op, a, b):
        ty = a.ty if a.ty in INT or a.ty == 'f32' else b.ty
        if a.lit and b.ty in ('u32', 'f32', 'u64'): ty = b.ty
        if op in ('==', '!='): return E(f'{a.val().at(5)} {op}= {b.val().at(5)}', 'bool', 4)
        if op in ('<', '>', '<=', '>='): return E(f'{a.val().at(6)} {op} {b.val().at(6)}', 'bool', 5)
        if op in ('&&', '||'): return E(f'{a.at(PREC[op])} {op} {b.at(PREC[op] + 1)}', 'bool', PREC[op])
        if op in ('|', '&', '^', '<<'):
            small = op == '&' and any(e.lit is not None and e.lit < 2 ** 31 for e in (a, b))
            return E(f'{a.at(PREC[op])} {op} {b.at(PREC[op] + 1)}', ty, PREC[op], raw=ty == 'u32' and not small)
        if op == '>>': return E(f'{a.at(10)} {">>>" if ty == "u32" else ">>"} {b.at(11)}', ty, 10)
        a, b = a.val(), b.val()
        if s.wrap and ty == 'u32' and op == '*' and any((e.lit or 0) > 65535 for e in (a, b)): return E(f'Math.imul({a.t}, {b.t})', ty, 20, raw=True)
        if s.wrap and ty == 'u32' and op == '+' and s.big: return E(f'{a.at(11)} + {b.at(12)}', ty, 11, raw=True)
        if op == '/' and ty in INT: return E(f'{a.at(12)} / {b.at(13)} | 0', ty, 6)
        return E(f'{a.at(PREC[op])} {op} {b.at(PREC[op] + 1)}', ty, PREC[op])
    def unary(s):
        if s.eat('-'):
            a = s.unary(); return E('-' + a.at(15), a.ty, 14, lit=None)
        if s.eat('!'): return E('!' + s.unary().at(15), 'bool', 14)
        return s.post(s.atom())
    def args(s):
        r = []
        s.need('(')
        while not s.eat(')'):
            s.eat('mut') or s.eat('move'); r.append(s.expr().val()); s.eat(',')
        return r
    def atom(s):
        k, v, _ = s.next()
        if k == 'num':
            f = '.' in v or 'e' in v.lower() and not v.startswith('0x')
            t = v.replace('_', ''); return E(re.sub(r'\.0$', '', t) if f else t, 'f32' if f else 'i32', lit=None if f else int(t, 0))
        if k == 'chr': c = v[1:-1]; return E(f"{ord(c)}", 'u8')
        if k == 'bstr': return s.bytes(v)
        if k == 'str': return s.string(v)
        if v in ('true', 'false'): return E(v, 'bool')
        if v == '(':
            a = s.expr()
            if s.eat(','):
                b = s.expr(); s.need(')'); return E(f'[{a.val().t}, {b.val().t}]', ('tuple', [a.ty, b.ty]))
            s.need(')'); return E(a.t, a.ty, a.p, a.raw, a.lit)
        if v == '[':
            r = []
            while not s.eat(']'):
                r.append(s.expr().val())
                if s.eat(';'): n = s.expr(); s.need(']'); return E(f'new {ARR["i32"]}({n.t})', ('arr', 'i32'))
                s.eat(',')
            return E('[' + ', '.join(x.t for x in r) + ']', ('vec', r[0].ty if r else '?'))
        if v == 'if': return s.ifexpr()
        if v == 'Vec':
            s.need('.'); what = s.next()[1]; s.need('<'); t = s.type(); s.need('>'); a = s.args()
            if what == 'filled': z = a[1].t in ('0', 'false'); return E(f'new {ARR[t]}({a[0].t})' + ('' if z else f'.fill({a[1].t})'), ('vec', t))
            return E('[]', ('vec', t))
        if v == 'std':
            s.need('.'); s.need('f32'); s.need('.'); n = s.next()[1]; a = s.args()
            return E(f'2 ** {a[0].at(14)}' if n == 'exp2' else f'Math.{n}({", ".join(x.t for x in a)})', 'f32', 13 if n == 'exp2' else 20)
        if v in STRUCT:
            if s.eat('.'): s.need('new'); a = s.args(); return E(f'{v}.create({", ".join(x.t for x in a)})', v)
            s.need('{'); got = {}
            while not s.eat('}'):
                n = s.next()[1]; want = STRUCT[v][n]
                e = s.expr().val() if s.eat(':') else E(n, want)
                if e.t == '[]' and False: pass
                if want[0] == 'vec' and want[1] == 'u32' and not e.t.startswith('new '): e = E(f'Uint32Array.from({e.t})', want)
                got[n] = e.t; s.eat(',')
            return E(f'new {v}({", ".join(got[n] for n in STRUCT[v])})', v)
        if s.tok[1] == '(' and v in FN: return E(f'{v}({", ".join(x.t for x in s.args())})', FN[v])
        t = s.look(v)
        if t is None: raise NameError(v + ' near ' + ' '.join(x[1] for x in s.k[max(0, s.i - 10):s.i + 6]))
        return E(v, t)
    def post(s, a):
        while True:
            if s.tok[1] == '[' and not s.tok[2]:
                s.next(); i = s.expr().val(); s.need(']'); a = E(f'{a.at(18)}[{i.t}]', a.ty[1])
            elif s.tok[1] == '.':
                s.next(); n = s.next()[1]
                if s.tok[1] != '(': a = E(f'{a.at(18)}.{n}', STRUCT[a.ty][n]); continue
                if n == 'sort_by':  # The one closure in the game: farthest first.
                    pass
                if n.startswith('to_'):
                    s.args(); t = n[3:]
                    if t in INT and a.ty == 'f32': a = E(f'{a.at(6)} | 0', t, 6)
                    elif t == 'f32': a = E(a.val().t, t, a.val().p)
                    elif t == 'u32' and a.ty == 'i32': a = E(a.t, t, a.p, raw=a.raw)
                    else: a = E(a.t, t, a.p, a.raw, a.lit)
                    continue
                r = s.args()
                if n == 'len': a = E(f'bytes({a.t}).length' if a.ty == 'str' else f'{a.at(18)}.length', 'u64')
                elif n == 'byte': a = E(f'bytes({a.t})[{r[0].t}]', 'u8')
                elif n == 'push': a = E(f'{a.at(18)}.push({r[0].t})', 'void')
                elif n == 'clear' and a.ty[0] == 'vec': a = E(f'{a.at(18)}.length = 0', 'void')
                elif n == 'truncate': a = E(f'{a.at(18)}.length = {r[0].t}', 'void')
                elif n == 'clone': a = E(f'{a.at(18)}.slice()', a.ty)
                else: a = E(f'{a.at(18)}.{n}({", ".join(x.t for x in r)})', METHODS[a.ty][n])
            elif s.tok[1] == '{' and False: pass
            else: return a
    def ifexpr(s):
        c = s.expr(); s.need('{'); a = s.expr().val(); s.need('}'); s.need('else')
        if s.eat('if'): b = s.ifexpr()
        else: s.need('{'); b = s.expr().val(); s.need('}')
        return E(f'{c.at(4)} ? {a.at(1)} : {b.t}', a.ty if a.ty != 'i32' or not a.lit else b.ty, 0)
    def bytes(s, v):
        raw = v[2:-1]; plain = '\\' not in raw
        body = re.sub(r'\\x([0-9a-f]{2})', lambda m: '%d,' % int(m[1], 16), raw)
        return E(f'Uint8Array.from({raw!r}, (c) => c.charCodeAt(0))' if plain else f'Uint8Array.of({body.rstrip(",")})', ('arr', 'u8'))
    def string(s, v):
        def sub(m):
            q = P(m[1] or m[2]); q.scope, q.wrap, q.big = s.scope, False, False; return '${' + q.expr().val().t + '}'
        if '$' not in v: return E(v if "'" in v else "'" + v[1:-1] + "'", 'str')
        return E('`' + re.sub(r'\$\{([^}]*)\}|\$(\w+)', sub, v[1:-1]) + '`', 'str')
    # ---- statements ----
    def block(s, ind, ret=None):
        s.need('{'); s.scope.append({}); out = []
        while True:
            out += [ind + c for c in s.comments()]
            if s.eat('}'): break
            out += s.stmt(ind, ret)
        s.scope.pop(); return out
    def last(s): return s.tok[1] == '}'
    def ifstmt(s, ind, ret):
        c = s.expr(); a = s.block(ind + '  ', ret); out = [f'{ind}if ({c.t}) {{'] + a
        if s.eat('else'):
            if s.eat('if'): r = s.ifstmt(ind, ret); return out + [ind + '} else ' + r[0].strip()] + r[1:]
            out += [ind + '} else {'] + s.block(ind + '  ', ret)
        out.append(ind + '}')
        if len(out) == 3 and len(out[1]) < 150 and out[1].strip().startswith(('return', 'g.', 'break', 'e.')): return [f'{ind}if ({c.t}) {out[1].strip()}']
        return out
    def stmt(s, ind, ret):
        t = s.tok; v = t[1]
        if v == 'let':
            s.next()
            if s.eat('('):
                n = [s.next()[1]]
                while s.eat(','): n.append(s.next()[1])
                s.need(')'); s.need('='); e = s.expr()
                for a, b in zip(n, e.ty[1]): s.scope[-1][a] = b
                return [f'{ind}const [{", ".join(n)}] = {e.t};']
            n = s.next()[1]; s.need(':'); ty = s.type(); s.need('='); e = s.expr().val(); x = e.t
            if ty in STRUCT and re.search(r'\b%s\.\w+ ([-+*/]?=) ' % n, s.body) and not x.startswith('new '): x = f'{e.at(18)}.copy()'
            s.scope[-1][n] = ty
            var = re.search(r'\b%s ([-+*/|&]?=) ' % n, s.body.replace(f'let {n}:', '', 1)) and not re.fullmatch(r'\W*', n)
            return [f'{ind}{"let" if var else "const"} {n} = {x};']
        if v == 'for':
            s.next(); n = s.next()[1]; ty = s.type() if s.eat(':') else None; s.need('in'); a = s.expr(); s.need('..'); b = s.expr()
            s.scope.append({n: ty or (b.ty if a.lit is not None else a.ty)}); body = s.block(ind + '  '); s.scope.pop()
            end = b.t if b.lit is not None or b.t in CONST else None
            return [f'{ind}for (let {n} = {a.t}' + (f'; {n} < {end}' if end else f', {n}End = {b.t}; {n} < {n}End') + f'; {n}++) {{'] + body + [ind + '}']
        if v == 'while': s.next(); c = s.expr(); return [f'{ind}while ({c.t}) {{'] + s.block(ind + '  ') + [ind + '}']
        if v == 'break': s.next(); return [ind + 'break;']
        if v == 'return':
            s.next()
            if s.tok[2] or s.last(): return [ind + 'return;']
            return [f'{ind}return {s.expr().val().t};']
        if v == 'if':
            # A closing `if` that carries the function's value becomes a conditional expression.
            if ret:
                at = s.i
                try:
                    s.next(); e = s.post(s.ifexpr())
                    if s.last(): return [f'{ind}return {e.t};']
                except Exception: pass
                s.i = at
            s.next(); return s.ifstmt(ind, None)
        if v == 'v' and s.peek(1)[1] == '.' and s.peek(2)[1] == 'sort_by':
            while s.next()[1] != '{': pass
            d = 1
            while d: d += {'{': 1, '}': -1}.get(s.next()[1], 0)
            return [ind + 'v.sort((a, b) => b.d - a.d);']
        e = s.expr(); o = s.tok[1]
        if s.tok[0] == 'op' and o in ('=', '+=', '-=', '*=', '/=', '|=') and not s.tok[2]:
            s.next(); return [f'{ind}{e.t} {o} {s.expr().val().t};']
        if ret and s.last(): return [f'{ind}return {e.val().t};']
        return [f'{ind}{e.t};']
    # ---- items ----
    def items(s, dry):
        out = []
        while True:
            com = s.comments()
            if s.tok[0] == 'end': return out
            s.wrap = s.big = False; hot = False
            while s.eat('@'):
                n = s.next()[1]
                if s.tok[1] == '(' and not s.tok[2]:
                    a = ''
                    while a != ')': a = s.next()[1]; s.wrap |= a == 'wrap'
            s.eat('pub'); k = s.next()[1]
            if k == 'namespace': s.next(); continue
            if k == 'const':
                n = s.next()[1]; s.need(':'); t = s.type(); s.need('='); e = s.expr().val(); CONST[n] = t; x = e.t
                if t[0] == 'arr' and x.startswith('['): x = f'{ARR[t[1]]}.of({x[1:-1]})'
                out.append(('const', n, com, [f'const {n} = {x};'])); continue
            if k == 'struct':
                n = s.next()[1]; s.need('{'); f = {}
                while not s.eat('}'): s.eat('pub'); m = s.next()[1]; s.need(':'); f[m] = s.type(); s.eat(',')
                STRUCT[n] = f; METHODS.setdefault(n, {}); out.append(('struct', n, com, [])); continue
            n = s.next()[1]; own = None
            if s.eat('.'): own, n = n, s.next()[1]
            s.need('('); a = []; s.scope = [{}]
            while not s.eat(')'): s.eat('mut'); m = s.next()[1]; s.need(':'); s.scope[0][m] = s.type(); a.append(m); s.eat(',')
            ret = s.type() if s.eat('->') else None
            if own: METHODS.setdefault(own, {})[n] = ret or 'void'
            else: FN[n] = ret or 'void'
            j, d = s.i, 0
            while True:
                q = s.k[j][1] if s.k[j][0] == 'op' else ''
                d += {'{': 1, '}': -1}.get(q, 0); j += 1
                if q == '}' and d == 0: break
            s.body = ' '.join(x[1] for x in s.k[s.i:j]).replace(' . ', '.')
            if dry: s.i = j; continue
            s.big = '374761393' in s.body
            if own and n == 'new': out.append(('method', own, com, [f'static create({", ".join(a)}) {{'] + s.block('  ', ret) + ['}']))
            elif own: out.append(('method', own, com, [f'{n}({", ".join(a[1:])}) {{', f'  const {a[0]} = this;'] + s.block('  ', ret) + ['}']))
            else: out.append(('fn', n, com, [f'function {n}({", ".join(a)}) {{'] + s.block('  ', ret) + ['}']))

def main():
    src = {f: (root / f'src/{f}.blood').read_text() for f in FILES}
    for f in FILES: P(src[f]).items(True) if f != 'maps' else CONST.update(MAPS=('arr', 'u8'))
    head = ["// SANGRÍA in JavaScript: the same game as src/*.blood, translated line by line by tools/tojs.py. Do not edit by hand.", "'use strict';",
            'const UTF8 = new TextEncoder(), KNOWN = new Map();', '// The lettering walks over UTF-8 bytes, as the Blood version does.',
            'function bytes(s) {', '  let b = KNOWN.get(s);', '  if (!b) { if (KNOWN.size > 500) KNOWN.clear(); KNOWN.set(s, b = UTF8.encode(s)); }', '  return b;', '}']
    out, meth = head, {}
    for f in FILES:
        its = P(src[f]).items(False); out += ['', f'// ---- {f} ----']
        for kind, n, com, body in its:
            if kind == 'method': meth.setdefault(n, []).append(com + body)
            elif kind != 'struct': out += com + body
    out += ['', '// ---- classes ----']
    for n, fs in STRUCT.items():
        names = list(fs); out += [f'class {n} {{', f'  constructor({", ".join(names)}) {{', '    ' + ' '.join(f'this.{x} = {x};' for x in names), '  }']
        if n not in ('Game', 'Cv'): out.append(f'  copy() {{ return new {n}({", ".join("this." + x for x in names)}); }}')
        for m in meth.get(n, []): out += ['  ' + l for l in m]
        out.append('}')
    js = '\n'.join(out) + '\n'
    js = js.replace("return (4278190080", "return (0xff000000")
    (root / 'js').mkdir(exist_ok=True); (root / 'js/sangria.js').write_text(js)
    bridge()
    print('js/sangria.js', len(js.splitlines()), 'lines')

def bridge():
    """Game state as a flat list of numbers, in the order of struct Game."""
    skip = {'tex', 'spr', 'gun', 'zb'}; a, b, js, jl = [], [], [], []
    put = lambda t, x: {'bool': f'if {x} {{ 1.0 }} else {{ 0.0 }}', 'f32': x, 'u8': f'{x}.to_u32().to_f32()'}.get(t, f'{x}.to_f32()')
    get = lambda t, x: {'bool': f'{x} != 0.0', 'f32': x, 'u8': f'{x}.to_u32().to_u8()'}.get(t, f'{x}.to_{t}()')
    jget = lambda t, x: x + ' !== 0' if t == 'bool' else x
    for n, t in STRUCT['Game'].items():
        if n in skip: continue
        if t[0] == 'vec' and t[1] in STRUCT:
            fs = STRUCT[t[1]]; k = len(fs)
            a += [f'    out[p] = g.{n}.len().to_f32()', '    p += 1', f'    for i in 0..g.{n}.len() {{', f'        let v: {t[1]} = g.{n}[i]']
            b += [f'    let n_{n}: u64 = s[p].to_u64()', '    p += 1', f'    g.{n}.clear()', f'    for _i: u64 in 0..n_{n} {{']
            sj, sl = [], []
            for j, (m, u) in enumerate(fs.items()):
                if u == 'u32':  # colours do not fit in the 24 exact bits of an f32
                    a += [f'        out[p + {j}] = (v.{m} & 0xffffff).to_f32()']; sj.append(f'out[p + {j}] = v.{m} & 0xffffff;')
                else: a += [f'        out[p + {j}] = {put(u, "v." + m)}']; sj.append(f'out[p + {j}] = v.{m};')
            b += [f'        g.{n}.push({t[1]} {{ ' + ', '.join(f'{m}: ' + (f'0xff000000 | s[p + {j}].to_u32()' if u == 'u32' else get(u, f's[p + {j}]')) for j, (m, u) in enumerate(fs.items())) + ' })']
            a += [f'        p += {k}', '    }']; b += [f'        p += {k}', '    }']
            js.append(f'  out[p++] = g.{n}.length; for (const v of g.{n}) {{ {" ".join(sj)} p += {k}; }}')
            jl.append(f'  g.{n}.length = 0; for (let i = s[p++]; i > 0; i--) {{ g.{n}.push(new {t[1]}(' + ', '.join(f'(0xff000000 | s[p + {j}]) >>> 0' if u == 'u32' else jget(u, f's[p + {j}]') for j, (m, u) in enumerate(fs.items())) + f')); p += {k}; }}')
        elif t[0] == 'vec':
            N = {'light': 16384, 'stain': 65536}.get(n, 1024)
            a += [f'    for i: u64 in 0..{N} {{ out[p + i] = {put(t[1], f"g.{n}[i]")} }}', f'    p += {N}']
            b += [f'    for i: u64 in 0..{N} {{ g.{n}[i] = {get(t[1], "s[p + i]")} }}', f'    p += {N}']
            js.append(f'  for (let i = 0; i < {N}; i++) out[p + i] = g.{n}[i]; p += {N};'); jl.append(f'  for (let i = 0; i < {N}; i++) g.{n}[i] = s[p + i]; p += {N};')
        elif t == 'u32':
            a += [f'    out[p] = (g.{n} >> 16).to_f32()', f'    out[p + 1] = (g.{n} & 0xffff).to_f32()', '    p += 2']; b += [f'    g.{n} = (s[p].to_u32() << 16) | s[p + 1].to_u32()', '    p += 2']
            js.append(f'  out[p++] = g.{n} >>> 16; out[p++] = g.{n} & 65535;'); jl.append(f'  g.{n} = ((s[p] << 16) | s[p + 1]) >>> 0; p += 2;')
        else:
            a += [f'    out[p] = {put(t, "g." + n)}', '    p += 1']; b += [f'    g.{n} = {get(t, "s[p]")}', '    p += 1']
            js.append(f'  out[p++] = {"+" if t == "bool" else ""}g.{n};'); jl.append(f'  g.{n} = {jget(t, "s[p++]")};')
    (root / 'src/state.blood').write_text('/// The whole running game as a list of numbers, to hand it over to the JavaScript version and back.\n/// Written by tools/tojs.py.\nnamespace sg\n\npub fn Game.save(g: Game, mut out: [f32]) -> u64 {\n    let p: u64 = 0\n' + '\n'.join(a) + '\n    p\n}\n\npub fn Game.restore(mut g: Game, s: [f32]) {\n    let p: u64 = 0\n' + '\n'.join(b) + '\n}\n')
    (root / 'js/state.js').write_text('// The whole running game as a list of numbers, to hand it over to the Blood version and back. Written by tools/tojs.py.\nfunction saveGame(g, out) {\n  let p = 0;\n' + '\n'.join(js) + '\n  return p;\n}\nfunction loadGame(g, s) {\n  let p = 0;\n' + '\n'.join(jl) + '\n}\n')
main()
