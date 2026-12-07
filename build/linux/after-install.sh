#!/bin/bash
# Sau khi cài TinHocLab: bật sandbox của Electron và cấp quyền AppArmor (Ubuntu 23.10+ chặn mặc định)
APP_DIR='/opt/${sanitizedProductName}'
# lệnh khởi động: nếu sandbox chưa được cấp quyền thì tự chạy với --no-sandbox để app vẫn mở được
rm -f '/usr/bin/${executable}'
cat > '/usr/bin/${executable}' <<LAUNCH
#!/bin/sh
S="$APP_DIR/chrome-sandbox"
if [ "\$(stat -c '%u %a' "\$S" 2>/dev/null)" = "0 4755" ]; then exec "$APP_DIR/${executable}" "\$@"; fi
exec "$APP_DIR/${executable}" --no-sandbox "\$@"
LAUNCH
chmod 755 '/usr/bin/${executable}'
if [ -f "$APP_DIR/chrome-sandbox" ]; then chown root:root "$APP_DIR/chrome-sandbox" || true; chmod 4755 "$APP_DIR/chrome-sandbox" || true; fi
if [ -f /etc/apparmor.d/abi/4.0 ] && command -v apparmor_parser >/dev/null 2>&1; then
  cat > /etc/apparmor.d/tinhoclab <<PROFILE
abi <abi/4.0>,
include <tunables/global>

profile tinhoclab "$APP_DIR/${executable}" flags=(unconfined) {
  userns,
  include if exists <local/tinhoclab>
}
PROFILE
  apparmor_parser --replace --write-cache --skip-read-cache /etc/apparmor.d/tinhoclab 2>/dev/null || true
fi
for f in /usr/share/applications/${executable}.desktop; do [ -f "$f" ] && sed -i "s#^Exec=[^ ]*#Exec=/usr/bin/${executable}#" "$f"; done
update-desktop-database /usr/share/applications 2>/dev/null || true
exit 0
