#!/bin/sh
# Monta em $1 a cópia do Comila que vai na pasta comila/ da página do Gameparty no claude.ai.
# A linha a mais carrega ponte.js, que liga o jogo à sala online aberta pela página do Gameparty.
set -e
cd "$(dirname "$0")/.."
mkdir -p "$1"
cp comic.js game.js models.js music.js online.js sim.js three.min.js view.js gameparty/ponte.js "$1/"
sed 's|<script src="three.min.js">|<script src="ponte.js"></script>&|' index.html > "$1/index.html"
grep -q ponte.js "$1/index.html"
