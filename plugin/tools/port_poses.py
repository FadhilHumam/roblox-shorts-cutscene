"""One-off port: the engine's procedural R6 anims (computePose in R6Character.tsx) -> Luau.
Usage: python tools/port_poses.py <R6Character.tsx> > out.lua, hand-fix the lines flagged --TODO (ternaries),
then paste between the BEGIN/END GENERATED markers in src/Pose.lua."""
import re, sys
src = open(sys.argv[1], encoding='utf-8').read().splitlines()
start = next(i for i, l in enumerate(src) if "if (anim === 'idle') {" in l)
end = next(i for i in range(start, len(src)) if src[i].strip() == 'return p;')
out = []
for l in src[start:end]:
    ind = re.match(r'\s*', l).group(0)
    s = l.strip()
    s = s.replace('Math.PI', 'math.pi').replace('Math.', 'math.').replace('===', '==').replace('||', 'or').replace('&&', 'and')
    s = re.sub(r'//', '--', s)
    m = re.match(r'^\} else if \((.*)\) \{(.*)$', s)
    if m: s = f'elseif {m.group(1)} then{m.group(2)}'
    m = re.match(r'^if \((.*)\) \{$', s)
    if m: s = f'if {m.group(1)} then'
    if s == '} else {': s = 'else'
    if s == '}': s = 'end'
    s = re.sub(r'^const (\w+) = ', r'local \1 = ', s)
    m = re.match(r'^(p\.\w+) ([-+])= (.*);(.*)$', s)
    if m: s = f'{m.group(1)} = {m.group(1)} {m.group(2)} ({m.group(3)}){m.group(4)}'
    s = re.sub(r';(\s*--.*)?$', lambda mm: mm.group(1) or '', s)
    if '?' in s and not s.startswith('--'): s += ' --TODO ternary'
    out.append(ind + s)
print('\n'.join(out))
