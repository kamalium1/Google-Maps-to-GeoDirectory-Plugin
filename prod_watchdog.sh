#!/bin/bash
cd /home/z/my-project
export PORT=3000
export HOSTNAME=0.0.0.0
export NODE_OPTIONS="--max-old-space-size=256"
while true; do
    node .next/standalone/server.js 2>&1
    sleep 1
done
