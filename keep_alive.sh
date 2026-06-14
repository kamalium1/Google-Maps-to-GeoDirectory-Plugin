#!/bin/bash
cd /home/z/my-project
while true; do
    # Check if server is running
    if ! curl -s -o /dev/null http://localhost:3000/ 2>/dev/null; then
        echo "[$(date)] Server not running, starting..."
        # Kill any old processes
        pkill -f "next dev" 2>/dev/null
        sleep 1
        # Start fresh
        nohup npx next dev -p 3000 -H 0.0.0.0 > /tmp/next_alive.log 2>&1 &
        # Wait for it to be ready
        for i in $(seq 1 20); do
            if curl -s -o /dev/null http://localhost:3000/ 2>/dev/null; then
                echo "[$(date)] Server started successfully"
                break
            fi
            sleep 1
        done
    fi
    sleep 5
done
