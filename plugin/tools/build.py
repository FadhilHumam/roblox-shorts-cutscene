"""Builds ShortsCutscene.rbxmx from src/ and copies it to %LOCALAPPDATA%/Roblox/Plugins.
Layout: Script ShortsCutscene (src/init.server.lua) > ModuleScripts src/*.lua, Clips (src/Clips/init.lua) > rb_*."""
import os, shutil, sys
from xml.sax.saxutils import escape
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
ref = [0]
def item(cls, name, source, children=()):
    ref[0] += 1
    src = source.replace(']]>', ']]]]><![CDATA[>')
    kids = ''.join(children)
    return (f'<Item class="{cls}" referent="RBX{ref[0]}"><Properties><string name="Name">{escape(name)}</string>'
            f'<ProtectedString name="Source"><![CDATA[{src}]]></ProtectedString></Properties>{kids}</Item>')
read = lambda p: open(p, encoding='utf-8').read()
clips_dir = os.path.join(SRC, 'Clips')
clips = [item('ModuleScript', f[:-4], read(os.path.join(clips_dir, f))) for f in sorted(os.listdir(clips_dir)) if f.endswith('.lua') and f != 'init.lua']
mods = [item('ModuleScript', 'Clips', read(os.path.join(clips_dir, 'init.lua')), clips)]
for f in sorted(os.listdir(SRC)):
    if f.endswith('.lua') and f != 'init.server.lua':
        mods.append(item('ModuleScript', f[:-4], read(os.path.join(SRC, f))))
xml = ('<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" version="4">'
       + item('Script', 'ShortsCutscene', read(os.path.join(SRC, 'init.server.lua')), mods) + '</roblox>')
out = os.path.join(ROOT, 'ShortsCutscene.rbxmx')
open(out, 'w', encoding='utf-8').write(xml)
dest = os.path.join(os.environ['LOCALAPPDATA'], 'Roblox', 'Plugins')
os.makedirs(dest, exist_ok=True)
shutil.copy(out, dest)
print('built', out, os.path.getsize(out), 'bytes ->', dest)
