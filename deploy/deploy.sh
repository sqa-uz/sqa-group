#!/bin/bash
# Deploy the latest main to the Arsenal VDS. Run as root: /srv/sqa/app/deploy/deploy.sh
set -euo pipefail
cd /srv/sqa/app
sudo -u sqa git fetch --depth=1 origin main
sudo -u sqa git reset --hard origin/main
# npm ci refuses the current lock file; install keeps it in sync.
sudo -u sqa npm install --no-audit --no-fund
sudo -u sqa bash -c 'set -a; . /srv/sqa/.env; set +a; npx prisma migrate deploy && npm run build'
systemctl restart sqa
sleep 3
curl -fsS -o /dev/null -w "site: %{http_code}\n" -H "Host: www.sqa.uz" http://127.0.0.1:3000/uz
