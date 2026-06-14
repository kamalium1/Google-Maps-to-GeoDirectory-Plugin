#!/bin/bash
cd /home/z/my-project
while true; do
    npx next dev -p 3000 -H 0.0.0.0 2>&1
    echo "[$(date)] Server crashed, restarting..."
    sleep 1
done
