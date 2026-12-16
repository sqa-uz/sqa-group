#!/bin/bash
# Nightly database dump, 30 days kept; weekly photo archive.
# Installed as /usr/local/bin/sqa-backup.sh, run by /etc/cron.d/sqa-backup at 03:30.
set -euo pipefail
out=/srv/sqa/backups/sqa-$(date +%F).sql.gz
sudo -u postgres pg_dump sqa | gzip > "$out"
find /srv/sqa/backups -name "sqa-*.sql.gz" -mtime +30 -delete
if [ "$(date +%u)" = 7 ]; then tar -czf /srv/sqa/backups/uploads-$(date +%F).tar.gz -C /srv/sqa/app/public uploads; fi
find /srv/sqa/backups -name "uploads-*.tar.gz" -mtime +30 -delete
