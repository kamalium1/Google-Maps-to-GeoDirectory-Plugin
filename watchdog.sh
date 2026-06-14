#!/bin/bash
cd /home/z/my-project
export PORT=3000
export HOSTNAME=0.0.0.0
while true; do
    echo "[$(date)] Starting Next.js production server..."
    node .next/standalone/server.js 2>&1
    EXIT_CODE=$?
    echo "[$(date)] Server exited with code $EXIT_CODE, restarting in 2 seconds..."
    sleep 2
done
