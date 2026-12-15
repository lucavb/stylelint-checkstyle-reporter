#!/bin/sh
# Fail when a staged file exceeds the size limit (default 500 KB), like pre-commit's check-added-large-files.
max_kb="${MAX_FILE_KB:-500}"
status=0
for f in $(git diff --cached --name-only --diff-filter=AM); do
    size=$(git cat-file -s ":$f")
    if [ "$size" -gt $((max_kb * 1024)) ]; then
        echo "error: $f is $((size / 1024)) KB (limit ${max_kb} KB)" >&2
        status=1
    fi
done
exit $status
