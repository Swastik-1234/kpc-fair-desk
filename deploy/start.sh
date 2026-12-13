#!/usr/bin/env sh
# Hosted demo: one container runs the eve agent (internal, :2000) and the desk (public, $PORT).
# The disk is ephemeral on free hosts, so the fictional demo book is re-seeded on every boot.
set -e
cd /app
[ -f data/runtime/book.json ] || node scripts/seed_demo.ts
npx eve dev --no-ui --port 2000 &
# Wait for the agent before opening the desk.
for i in $(seq 1 60); do node -e "fetch('http://127.0.0.1:2000/').then(()=>process.exit(0)).catch(()=>process.exit(1))" && break; sleep 1; done
export HOST=0.0.0.0
exec node web/server.ts
