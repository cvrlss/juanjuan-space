"""Render an ignored Wrangler config. Never write the API token to disk."""
import json
import os
from pathlib import Path
import sys
import uuid

pages = Path(__file__).resolve().parents[1]/'backend'
cfg = json.loads((pages/'wrangler.template.json').read_text('utf-8'))
assert cfg['name'] == 'juanjuan' and cfg['d1_databases'][0]['binding'] == 'DB'
if sys.argv[1:] == ['--local']:
    value = '00000000-0000-4000-8000-000000000001'
elif len(sys.argv) == 1:
    value = os.environ.get('CLOUDFLARE_D1_DATABASE_ID', '').strip()
    try:
        if not uuid.UUID(value).int or value.endswith('000000000001'):
            raise ValueError
    except ValueError:
        raise SystemExit('Missing or invalid CLOUDFLARE_D1_DATABASE_ID.') from None
else:
    raise SystemExit('Usage: python scripts/configure.py [--local]')
cfg['d1_databases'][0]['database_id'] = str(uuid.UUID(value))
(pages/'wrangler.json').write_text(json.dumps(cfg, indent=2)+'\n', encoding='utf-8')
