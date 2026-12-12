#!/bin/bash
# Sau khi cài: bật sandbox Electron (chrome-sandbox SUID + AppArmor cho Ubuntu 23.10+/Mint 22+), lệnh khởi động, lối tắt menu.
# Đường dẫn có dấu cách (/opt/IT Island) nên mọi chỗ đều phải để trong ngoặc kép.
APP_DIR="/opt/${sanitizedProductName}"
BIN="/usr/bin/${executable}"
SANDBOX="$APP_DIR/chrome-sandbox"
if [ -f "$SANDBOX" ]; then chown root:root "$SANDBOX" || true; chmod 4755 "$SANDBOX" || true; fi
chmod 755 "$APP_DIR/${executable}" 2>/dev/null || true
# AppArmor (Ubuntu 24.04 chặn user namespace): cho phép đúng file chạy của app dùng userns → sandbox vẫn bật
if [ -d /etc/apparmor.d ] && command -v apparmor_parser >/dev/null 2>&1; then
  ABI=""; [ -f /etc/apparmor.d/abi/4.0 ] && ABI="abi <abi/4.0>,"
  cat > "/etc/apparmor.d/${executable}" <<PROFILE
$ABI
include <tunables/global>

profile ${executable} "$APP_DIR/${executable}" flags=(unconfined) {
  userns,
  include if exists <local/${executable}>
}
PROFILE
  apparmor_parser --replace --write-cache --skip-read-cache "/etc/apparmor.d/${executable}" 2>/dev/null || true
fi
# lệnh khởi động: chỉ khi sandbox không dùng được (ổ gắn nosuid, chmod thất bại) mới chạy --no-sandbox và báo ra log
rm -f "$BIN"
cat > "$BIN" <<LAUNCH
#!/bin/sh
if [ "\$(stat -c '%u %a' "$SANDBOX" 2>/dev/null)" = "0 4755" ]; then exec "$APP_DIR/${executable}" "\$@"; fi
echo "[${executable}] chrome-sandbox chưa có quyền SUID – chạy không sandbox. Sửa: sudo chown root:root '$SANDBOX' && sudo chmod 4755 '$SANDBOX'" >&2
exec "$APP_DIR/${executable}" --no-sandbox "\$@"
LAUNCH
chmod 755 "$BIN"
# lối tắt menu: thay cả dòng Exec (electron-builder ghi Exec="/opt/IT Island/..." có dấu cách)
for f in "/usr/share/applications/${executable}.desktop"; do [ -f "$f" ] && sed -i "s#^Exec=.*#Exec=$BIN %U#" "$f"; done
update-desktop-database /usr/share/applications 2>/dev/null || true
gtk-update-icon-cache -f -t /usr/share/icons/hicolor 2>/dev/null || true
exit 0
