"""index.html の中のすべての <script> を node --check で構文検査する．"""
import re, subprocess, sys, tempfile, pathlib
html = pathlib.Path(__file__).resolve().parent.parent.joinpath('index.html').read_text(encoding='utf-8')
scripts = re.findall(r'<script(?![^>]*src)[^>]*>(.*?)</script>', html, re.S)
bad = 0
for i, s in enumerate(scripts):
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f:
        f.write(s)
    r = subprocess.run(['node', '--check', f.name], capture_output=True, text=True)
    if r.returncode:
        bad += 1; print(f'script {i}: {r.stderr[:400]}')
print(f'{len(scripts)} scripts, {bad} with syntax errors')
sys.exit(1 if bad or not scripts else 0)
