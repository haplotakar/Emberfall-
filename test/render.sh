#!/bin/bash
set -eu
here="$(dirname "$(realpath "$0")")"
out=${CAPTURES:-"$here/../out/previews"}
mkdir -p "$out"
cd "$TOOLS/sample"
export LD_LIBRARY_PATH="$PWD"
style="shoujo anime, clear lineart, modern cel shading, expressive eyes, pastel rim light, detailed anime illustration"
sample(){
  echo "Rendering $1"
  ./sd-cli -m ../MeinaPastelV2.safetensors --type f16 --mmap -t 4 --steps 18 --cfg-scale 7 --clip-skip 2 --sampling-method dpm++2m --scheduler karras --vae-tiling --vae-tile-overlap 0.25 -W 512 -H "$4" -s "$3" -p "$2, $style" -n "low quality, lowres, blurry, text, letters, watermark, bad anatomy, extra fingers, deformed, nudity, nsfw, child, baby, cropped head, more than one person" -o "$out/$1.png" > "../$1.log" 2>&1
}
if [ "$1" = elf ];then
sample Half-elf "full body, head to toe, wide shot, feet in frame, solo, 1woman, mature adult woman age 28, half elf, pointed ears, (long blonde high ponytail tied with a red ribbon:1.3), sapphire blue eyes, large bust, fitted black lace-up bodice with red piping over white blouse, (black and red pleated skirt:1.25), mid thigh skirt, sheer black thighhighs, (brown leather travel boots:1.2), elegant pose, standing on a sunlit forest trail, detailed green bokeh, fantasy rpg" 36412 768
sample Half-elf-portrait "solo, portrait, head and shoulders, 1woman, age 28, mature adult half elf, pointed ears, long blonde high ponytail tied with a red ribbon, sapphire blue eyes, confident smile, fitted black lace-up bodice over white blouse, red details, green forest bokeh, beautiful face" 36412 512
else
sample Elara "solo, portrait, adult woman, 30 years old, mature tavern keeper, wavy auburn hair in messy bun, green eyes, freckles, silver earrings, confident smile, high collar dark teal dress, cozy tavern, amber lanterns in background" 213 512
sample Kaede "solo, portrait, mature dragon woman, 27 years old, silver white hair, two small dark curved horns, golden slit eyes, quiet expression, red high collar embroidered fantasy coat, moonlit mountains" 7713 512
sample Marcus "solo, portrait, 1man, 34 years old, masculine handsome knight, dark tousled short brown hair, trimmed beard, warm brown eyes, confident smile, steel guard armor, dark navy cloak, evening lights in background" 142 512
fi
