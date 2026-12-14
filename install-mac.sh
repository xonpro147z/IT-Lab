#!/bin/sh
# Cài IT Island trên macOS bằng một dòng lệnh, không cần "xattr -cr":
#   Học sinh:  curl -fsSL https://raw.githubusercontent.com/xonpro147z/IT-Lab/main/install-mac.sh | sh
#   Giáo viên: curl -fsSL https://raw.githubusercontent.com/xonpro147z/IT-Lab/main/install-mac.sh | sh -s teacher
# Tệp tải bằng curl không bị macOS gắn cờ "tải từ Internet" nên mở được ngay. Cài vào /Applications (máy quản trị)
# hoặc ~/Applications nếu không ghi được /Applications.
set -e
ROLE="${1:-student}"
ARCH=$(uname -m); [ "$ARCH" = "arm64" ] || ARCH=x64
API=https://api.github.com/repos/xonpro147z/IT-Lab/releases/latest
URLS=$(curl -fsSL "$API" | grep -o '"browser_download_url": *"[^"]*"' | sed 's/.*"\(http[^"]*\)"/\1/')
if [ "$ROLE" = "teacher" ]; then PICK=$(echo "$URLS" | grep -i 'GiaoVien'); else PICK=$(echo "$URLS" | grep -vi 'GiaoVien'); fi
URL=$(echo "$PICK" | grep -- "-$ARCH\.zip$" | head -1)
[ -n "$URL" ] || URL=$(echo "$PICK" | grep -- "-$ARCH\.dmg$" | head -1)
[ -n "$URL" ] || { echo "Không tìm thấy bộ cài cho máy $ARCH"; exit 1; }

DEST=/Applications; [ -w "$DEST" ] || { DEST="$HOME/Applications"; mkdir -p "$DEST"; }
TMP=$(mktemp -d); trap 'hdiutil detach "$TMP/m" -quiet 2>/dev/null; rm -rf "$TMP"' EXIT
echo "Đang tải $(basename "$URL") …"
curl -fL --progress-bar -o "$TMP/pkg" "$URL"
mkdir -p "$TMP/x"
case "$URL" in
  *.zip) ditto -x -k "$TMP/pkg" "$TMP/x" ;;
  *.dmg) mkdir -p "$TMP/m"; hdiutil attach "$TMP/pkg" -nobrowse -quiet -mountpoint "$TMP/m"; cp -R "$TMP"/m/*.app "$TMP/x/" ;;
esac
APP=$(ls -d "$TMP"/x/*.app | head -1); NAME=$(basename "$APP")
pkill -f "$DEST/$NAME/Contents/MacOS/" 2>/dev/null || true
rm -rf "$DEST/$NAME"; ditto "$APP" "$DEST/$NAME"
xattr -cr "$DEST/$NAME" 2>/dev/null || true
echo "✓ Đã cài $NAME vào $DEST – từ nay phần mềm tự cập nhật."
open "$DEST/$NAME"
