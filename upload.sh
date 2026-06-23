#!/usr/bin/env zsh

set -e 
set -o pipefail 
set -u

printf "Please select environment uat or prd:"

read -r  ENV_CHOICE

CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)

if [[ "${CURRENT_BRANCH}" != "${ENV_CHOICE}" ]];then
    echo "❌ wrong target branch!!!"
    exit 1
fi


CURRENT_ARCHIVE_DIR="$(pwd)/build"

REMOTE_HOST="prd_jumper"
REMOTE_PROJECT_DIR="/var/project/spring_workspace"

echo "=========0. run build =========="
npm run build

echo "=========1. send build =========="

rsync -avzP --delete --checksum "${CURRENT_ARCHIVE_DIR}/" "${REMOTE_HOST}:${REMOTE_PROJECT_DIR}/build"

echo "=========2. execute remote deploy.sh=========="
#-t 强制开启一个tty终端，回传输出信息
ssh -t "${REMOTE_HOST}" "/var/project/spring_workspace/deploy.sh"

echo "========= clean history =========="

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

echo "========= Finish  =========="