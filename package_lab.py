"""Package only lab sources and public examples. Run after build.py and notebook.py."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo
import hashlib
import subprocess
import sys

root = Path(__file__).resolve().parent
dist = root/'dist'
files = [
    'README.md', 'CITATION.cff', 'FACILITATOR.md', 'reference.json', 'app.js', 'art.js', 'style.css','index.template.html',
    'build.py', 'check.cjs','notebook.py','package_lab.py',
    'harness/lab_fixtures.json','harness/lab_test.go','harness/verify.py','harness/README.md','harness/Apache-2.0.txt',
    '.github/workflows/trace-lab.yml',
    'CONTRIBUTING.md', 'classroom/README.md', 'classroom/teaching.md',
    'classroom/observation.md', 'classroom/inspect_pair.py', 'classroom/build.py',
    'classroom/verify.py', 'classroom/check.cjs', 'classroom/exercise.template.html',
]
pilot = dist / 'classroom' / 'index.html'
pilot.parent.mkdir(parents=True, exist_ok=True)
subprocess.run([sys.executable, '-B', str(root/'classroom'/'build.py')], check=True)
subprocess.run([sys.executable, '-B', str(root/'classroom'/'verify.py')], check=True)
assert hashlib.sha256((root/'reference.json').read_bytes()).hexdigest()=='d11fbfb05a81457373d0e84b4683116dc837ce35847320636c7df11657c5a80c'
for family in ['onest','jetbrains-mono']:
    files.append(f'assets/{family}-LICENSE.txt')
    for lang in ['latin','cyrillic']:
        files.append(f'assets/{family}-{lang}-wght-normal.woff2')
members = {f:dist/f for f in ['index.html', 'Trace-Lab.ipynb', 'classroom/index.html']}
members.update({f:root/f for f in files})
with ZipFile(dist/'Trace-Lab.zip','w') as z:
    for name, path in members.items():
        info = ZipInfo(name)
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        z.writestr(info, path.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
with ZipFile(dist/'Trace-Lab.zip') as z:
    assert z.testzip() is None
    assert z.namelist()==list(members)
    assert all(z.read(name)==path.read_bytes() for name,path in members.items())
    print(len(z.namelist()),"items verified")

if __name__ == '__main__':
    if '--site' in sys.argv:
        site = root/'docs'
        site.mkdir(exist_ok=True)
        (site/'.nojekyll').write_bytes(b'')
        (site/'classroom').mkdir(exist_ok=True)
        for name in ['index.html', 'Trace-Lab.ipynb', 'Trace-Lab.zip', 'classroom/index.html']:
            (site/name).write_bytes((dist/name).read_bytes())
