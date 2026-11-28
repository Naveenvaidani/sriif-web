#!/bin/sh
# Apply database migrations, create the first admin if needed, then hand PID 1 to the Next.js server.
set -e
cd /migrator && node node_modules/prisma/build/index.js migrate deploy
node /migrator/bootstrap.mjs
cd /app && exec node server.js
