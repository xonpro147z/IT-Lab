#!/bin/bash
rm -f "/usr/bin/${executable}"
if [ -f "/etc/apparmor.d/${executable}" ]; then apparmor_parser -R "/etc/apparmor.d/${executable}" 2>/dev/null || true; rm -f "/etc/apparmor.d/${executable}"; fi
exit 0
