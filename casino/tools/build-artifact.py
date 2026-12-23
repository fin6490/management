#!/usr/bin/env python3
"""Package the game as a private page on claude.ai.

    python3 tools/build-artifact.py <out-dir>

Copies what the game needs into <out-dir> and prints the list of files to publish. The page keeps its
scripts and styles as separate files. The service worker and install manifest are left out, because a
claude.ai page can't use them. In there, characters talk through the viewer's own Claude account.
"""
import os, re, shutil, sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1]
if os.path.exists(out) and os.listdir(out):
    sys.exit(f'{out} is not empty: give a new folder')
for d in ('css', 'js', 'assets'):   # the 3D room's own files aren't a kind a claude.ai page can hold: there, the plain room is what you get
    shutil.copytree(os.path.join(root, d), os.path.join(out, d), ignore=shutil.ignore_patterns('*.bin'))

html = open(os.path.join(root, 'index.html')).read()
html = re.sub(r'\s*<link rel="(?:manifest|apple-touch-icon)"[^>]*>', '', html)
html = re.sub(r'\s*<meta name="(?:apple-)?mobile-web-app[^>]*>', '', html)
about = ('The Meridian, a casino story game in three levels. The first is a drawn town of casinos, bars and shops '
         'with blackjack, craps, roulette, poker and slots; the second is a rainy city at night with a case to solve; '
         'the third is one room in first-person 3D. You walk about, talk to people, play the tables and make choices.')
html = html.replace('</title>', f'</title>\n<meta name="claude:search" content="{about}">', 1)
open(os.path.join(out, 'index.html'), 'w').write(html)
for base, _, names in sorted(os.walk(out)):
    for n in sorted(names):
        print(os.path.relpath(os.path.join(base, n), out))
