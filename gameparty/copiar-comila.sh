#!/bin/sh
# Monta em $1 a cópia do Comila que vai na pasta comila/ da página do Gameparty no claude.ai.
# A linha a mais empresta ao jogo a sala online da página do Gameparty.
set -e
cd "$(dirname "$0")/.."
mkdir -p "$1"
cp comic.js game.js models.js music.js online.js sim.js three.min.js view.js "$1/"
sed 's|<script src="three.min.js">|<script>try{const c=parent.claude;if(parent!==window\&\&c)window.claude={use:n=>c.use(n)}}catch(_){}</script>&|' index.html > "$1/index.html"
grep -q parent.claude "$1/index.html"
