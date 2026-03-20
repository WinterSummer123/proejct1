#!/usr/bin/env zsh

set -e 
set -o pipefail 
set -u


CURRENT_ARCHIVE_DIR="$(pwd)/build"

REMOTE_HOST="test_jumper"
REMOTE_PROJECT_DIR="/var/project/spring_workspace"

echo "=========1. send build =========="

rsync -avzP --delete --checksum "${CURRENT_ARCHIVE_DIR}/" "${REMOTE_HOST}:${REMOTE_PROJECT_DIR}/build"

echo "=========2. execute remote deploy.sh=========="
#-t 强制开启一个tty终端，回传输出信息
ssh -t "${REMOTE_HOST}" "/var/project/spring_workspace/deploy.sh"


echo "========= Finish =========="