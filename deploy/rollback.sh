#!/bin/bash
set -euo pipefail


REMOTE_HOST="prd_spring"
REMOTE_RELEASE_BASE="/var/www/releases"
REMOTE_WWWW_BASE="/var/www/html"

echo "============ Rollback Versions ============"

CURRENT_VERSION=$(ssh "${REMOTE_HOST}" "readlink -f '${REMOTE_WWWW_BASE}/current' 2>/dev/null || true")
echo "Current version is : ${CURRENT_VERSION}"


ssh "${REMOTE_HOST}" "cd '${REMOTE_RELEASE_BASE}' && ls -1dt */"

# -p 显示提示信息，-r 用户输入的内容里面如果有转义字符则不进行处理，原样保留
# -s 隐藏不现实输入内容（如密码）
read -rp "input the version to change: " VERSION


ssh  "${REMOTE_HOST}" bash <<EOF
    set -euo pipefail
    
    #这个变量是在远端的上下文的变量
    TARGET_RELEASE="${REMOTE_RELEASE_BASE}/${VERSION}"

    #这里要转义哦，表示在远端解析这个变量
    if [ ! -d "\${TARGET_RELEASE}" ]; then
        echo "error: The version ${REMOTE_RELEASE_BASE} dosen't exist "
        exit 1
    fi

    ln -sfn "\${TARGET_RELEASE}" "${REMOTE_WWWW_BASE}/current"

    echo "Change to: \$(readlink -f ${REMOTE_WWWW_BASE}/current)"
EOF

echo "============ Finish ============"