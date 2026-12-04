#!/bin/sh
# Saca N cuadros parejos de un video (por defecto 180) para el recorrido.
# Uso: sh herramientas/video_a_cuadros.sh video.mp4 carpeta_origen [N]
set -e
V="$1"; O="$2"; N="${3:-180}"
mkdir -p "$O/cuadros"; rm -f "$O/cuadros/"*
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
FPS=$(python3 -c "print($N/$D)")
ffmpeg -v error -i "$V" -vf "fps=$FPS,scale=1920:-2:flags=lanczos" -frames:v "$N" -q:v 2 "$O/cuadros/%03d.jpg"
ls "$O/cuadros" | wc -l
