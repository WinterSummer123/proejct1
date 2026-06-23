#!/bin/bash

set -e 
set -o pipefail 
set -u

INCOMING_DIR="/var/project/spring_workspace/build"

REMOTE_HOST="prd_spring"
REMOTE_WWWW_BASE="/var/www/html/current"

echo "============ Check Incoming Dir ============"
if [ ! -f "${INCOMING_DIR}/index.html" ]; then
    echo "error: ${INCOMING_DIR}/index.html not exist. upload build  first "
    exit 1;
fi


echo "============ Make Target Dir ============"

ssh "${REMOTE_HOST}" bash <<EOF
    if [ ! -d "${REMOTE_WWWW_BASE}" ];then
        mkdir -p "${REMOTE_WWWW_BASE}"
    fi
EOF


echo "============ Rsync File To Target Server ============"

rsync -avzP --delete \
        "${INCOMING_DIR}/" \
        "${REMOTE_HOST}:${REMOTE_WWWW_BASE}"

echo "============ Clean history ============"

ssh "${REMOTE_HOST}" bash <<EOF
    truncate -s 0 /var/log/wtmp
    truncate -s 0 /var/log/btmp
    truncate -s 0 /var/log/lastlog
    truncate -s 0 /var/log/auth.log
    rm -f /var/log/auth.log.*.gz
    journalctl --rotate
    journalctl --vacuum-time=1s
    truncate -s 0 ~/.bash_history
    history -c
EOF

echo "============ Finish Target Web Server ============" 


