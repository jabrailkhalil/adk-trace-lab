"""Assemble one self-contained file. Usage: python build.py [reference.json]."""
from pathlib import Path
import base64, hashlib, json, sys
HERE = Path(__file__).resolve().parent
REV = 'ca97e7d96849d76ee5459cce69d433e7a9f75e51'

def fonts():
    css = ''
    for family, name in [('Onest', 'onest'), ('JetBrains', 'jetbrains-mono')]:
        license_text = (HERE / 'assets' / (name + '-LICENSE.txt')).read_text(encoding='utf8')
        css += '/*\n'+license_text+'\n*/\n'
        for lang, unicode_range in [('latin','U+0000-00FF,U+2000-206F,U+20AC,U+2122,U+2190-2199,U+2212,U+FEFF,U+FFFD'), ('cyrillic','U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116')]:
            data = (HERE/'assets'/f'{name}-{lang}-wght-normal.woff2').read_bytes()
            css += ('@font-face{font-family:'+family+';font-style:normal;font-weight:100 800;font-display:swap;src:url(data:font/woff2;base64,'+base64.b64encode(data).decode()+') format("woff2");unicode-range:'+unicode_range+'}\n')
    return css

def build(path):
    raw = path.read_bytes()
    data = json.loads(raw)
    assert set(data['cases']) == {'retry','no_error','approval','loop','truncated','history'}
    if path.name != 'smoke.json':
        assert data['commit'] == REV
        assert data['allowlist']['complete']['accepted'] and not data['allowlist']['missing_tool_error']['accepted']
    def read(p):
        return (HERE/p).read_text(encoding='utf-8')
    s = read('index.template.html')
    for key, value in [('FONT',fonts()),('CSS',read('style.css')),('ART',read('art.js')),('CODE',read('app.js')),('DATA',json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c'))]:
        assert s.count('@@'+key+'@@') == 1
        s = s.replace('@@'+key+'@@',value)
    dest = HERE / 'dist' / ('preview.html' if path.name=='smoke.json' else 'index.html')
    dest.parent.mkdir(parents=True,exist_ok=True)
    dest.write_bytes(s.encode())
    print(dest.name, len(s.encode()), hashlib.sha256(raw).hexdigest())
if __name__=='__main__':
    build(Path(sys.argv[1]) if len(sys.argv)>1 else HERE/'reference.json')
