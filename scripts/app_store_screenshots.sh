#!/bin/bash
set -euo pipefail

usage() {
  cat >&2 <<'USAGE'
Usage:
  app_store_screenshots.sh capture SIMULATOR_UDID OUTPUT.jpg
  app_store_screenshots.sh import IPHONE_CAPTURE.png OUTPUT.jpg
  app_store_screenshots.sh check OUTPUT.jpg [OUTPUT.jpg ...]

Uses the original portrait dimensions and exports opaque JPEG at maximum quality.
Accepts the large and medium Dynamic Island and large Face ID upload dimensions.
USAGE
  exit 2
}

validate() {
  local file=$1 fields width height format alpha
  fields=$(/usr/bin/sips -g pixelWidth -g pixelHeight -g format -g hasAlpha "$file")
  width=$(awk '$1 == "pixelWidth:" {print $2}' <<< "$fields")
  height=$(awk '$1 == "pixelHeight:" {print $2}' <<< "$fields")
  format=$(awk '$1 == "format:" {print $2}' <<< "$fields")
  alpha=$(awk '$1 == "hasAlpha:" {print $2}' <<< "$fields")

  case "${width}x${height}" in
    1260x2736|1290x2796|1320x2868|1284x2778|1242x2688|1179x2556|1206x2622) ;;
    *)
      printf 'Unexpected dimensions %sx%s for %s. Use a supported iPhone original.\n' "$width" "$height" "$file" >&2
      return 1
      ;;
  esac

  if [[ "$format" != jpeg || "$alpha" != no ]]; then
    printf 'Expected opaque JPEG: %s\n' "$file" >&2
    return 1
  fi
}

case "${1:-}" in
  check)
    [[ $# -ge 2 ]] || usage
    shift
    for file in "$@"; do
      validate "$file"
      printf '%s\n' "$file"
    done
    exit 0
    ;;
  capture|import)
    [[ $# -eq 3 && "$3" == *.jpg ]] || usage
    ;;
  *) usage ;;
esac

mode=$1
source=$2
output=$3
parent=$(dirname "$output")
mkdir -p "$parent"
work=$(mktemp -d "$parent/.matchroom-screen.XXXXXX")
trap 'rm -rf "$work"' EXIT

if [[ "$mode" == capture ]]; then
  xcrun simctl io "$source" screenshot --type=png "$work/source.png"
  source="$work/source.png"
fi

/usr/bin/sips -s format jpeg -s formatOptions 100 "$source" --out "$work/screenshot.jpg" >/dev/null
validate "$work/screenshot.jpg"
mv "$work/screenshot.jpg" "$output"
printf '%s\n' "$output"
