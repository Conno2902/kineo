#!/bin/bash
# $1 = name (wav), $2 = target LUFS (or "peak"), $3 = out
in="$1.wav"; tgt="$2"; out="$3"
if [ "$tgt" = "peak" ]; then
  g=$(python3 -c "
import numpy as np, scipy.io.wavfile as w
sr,x=w.read('$in'); x=x.astype(float)/32768; print(round(-4.0-20*np.log10(np.abs(x).max()),2))")
else
  I=$(ffmpeg -hide_banner -nostats -i "$in" -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1 | awk '{print $2}')
  g=$(python3 -c "print(round($tgt - ($I), 2))")
fi
ffmpeg -hide_banner -loglevel error -y -i "$in" -af "volume=${g}dB,alimiter=limit=0.82:attack=1:release=60:level=disabled" -c:a aac -b:a 96k -movflags +faststart "$out"
echo "$out gain=${g}dB size=$(stat -c %s "$out")"
ffmpeg -hide_banner -nostats -i "$out" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tail -2 | tr '\n' ' '; echo
