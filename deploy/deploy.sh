#!/bin/bash

set -e 
set -o pipefail 
set -u

TIME=$(date +"%Y%m%d_%H%M%S")
INCOMING_DIR="/var/project/spring_workspace/build"

REMOTE_HOST="prd_spring"
REMOTE_WWWW_BASE="/var/www/html"
REMOTE_RELEASE_BASE="/var/www/releases"
REMOTE_RELEASE_TARGET_DIR="/var/www/releases/${TIME}"

echo "============ Check Incoming Dir ============"
if [ ! -f "${INCOMING_DIR}/index.html" ]; then
    echo "error: ${INCOMING_DIR}/index.html not exist. upload build  first "
    exit 1;
fi


CURRENT_TARGET="$(ssh "${REMOTE_HOST}" "readlink -f '${REMOTE_WWWW_BASE}/current' 2>/dev/null || true")"

echo "============ Make Target Dir ============"
ssh "${REMOTE_HOST}" "mkdir -p '${REMOTE_RELEASE_TARGET_DIR}'" 


echo "============ Rsync File To Target Server ============"
if [ -n "${CURRENT_TARGET}" ] && [ "${CURRENT_TARGET}" != "${REMOTE_WWWW_BASE}/current" ]; then

    rsync -avzP --delete \
         --link-dest="${CURRENT_TARGET}" \
         "${INCOMING_DIR}/" \
         "${REMOTE_HOST}:${REMOTE_RELEASE_TARGET_DIR}"
else
     rsync -avzP --delete \
         "${INCOMING_DIR}/" \
         "${REMOTE_HOST}:${REMOTE_RELEASE_TARGET_DIR}"
fi


echo "============ Change Current Soft Link ============"

ssh "${REMOTE_HOST}" bash <<EOF

ln -sfn '${REMOTE_RELEASE_TARGET_DIR}' '${REMOTE_WWWW_BASE}/current'

cd "${REMOTE_RELEASE_BASE}"

ls -1dt */ | tail -n +5 | xargs -r rm -rf

EOF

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

