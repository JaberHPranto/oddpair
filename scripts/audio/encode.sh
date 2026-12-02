#!/usr/bin/env bash
# Regenerates public/sounds from scratch: python3 + numpy + ffmpeg required.
set -euo pipefail
tmp="$(mktemp -d)"
python3 "$(dirname "$0")/synth.py" "$tmp"
for wav in "$tmp"/*.wav; do
  name="$(basename "$wav" .wav)"
  ffmpeg -hide_banner -loglevel error -y -i "$wav" -ac 1 -codec:a libmp3lame -b:a 96k "public/sounds/$name.mp3"
done
rm -rf "$tmp"
