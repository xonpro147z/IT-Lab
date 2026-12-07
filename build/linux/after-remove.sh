#!/bin/bash
rm -f '/usr/bin/${executable}'
if [ -f /etc/apparmor.d/tinhoclab ]; then apparmor_parser -R /etc/apparmor.d/tinhoclab 2>/dev/null || true; rm -f /etc/apparmor.d/tinhoclab; fi
exit 0
