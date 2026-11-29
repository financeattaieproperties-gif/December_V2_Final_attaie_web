"""Record local delivery checks and artifact hashes; never contacts a server."""
import hashlib
import json
from pathlib import Path
import sys

root = Path(__file__).resolve().parent.parent
release = Path(sys.argv[1]).resolve()
if release.parent != root / 'releases' or not (release / 'dist/index.html').is_file():
    raise SystemExit('Use a prepared release directly under releases/.')
verification = root / 'docs/verification/2026-11-28'
validation = root / 'releases/validation'
checks = {}
for name in ['final-android-delivery', 'final-sales-android', 'final-package', 'final-public-screens', 'final-regression-rerun']:
    state = json.loads((validation / f'{name}.json').read_text())
    if state['status'] != 'passed':
        raise SystemExit(f'Incomplete verification: {name}')
    checks[name] = {'passed': True, 'finishedAt': state['finishedAt']}
artifacts = []
inventory = []
for file in sorted(release.rglob('*')):
    if not file.is_file() or file.name == 'manifest.json' or file.suffix == '.zip' or 'local-smoke' in file.parts:
        continue
    inventory.append({'path': file.relative_to(release).as_posix(), 'bytes': file.stat().st_size, 'sha256': hashlib.sha256(file.read_bytes()).hexdigest()})
(release / 'manifest.json').write_text(json.dumps(inventory, indent=2) + '\n', encoding='utf-8')
for name in ['UPLOAD-WEBSITE-CONTENTS.zip', 'UPLOAD-PRIVATE-OUTSIDE-WEBROOT.zip', 'ATTAIE-CUSTOMER-DEBUG.apk', 'ATTAIE-SALES-DEBUG.apk']:
    file = release / name
    artifacts.append({'path': file.relative_to(root).as_posix(), 'bytes': file.stat().st_size, 'sha256': hashlib.sha256(file.read_bytes()).hexdigest()})
screens = {directory.name: len(list(directory.rglob('*.png'))) for directory in (verification / 'screenshots').iterdir() if directory.is_dir()}
result = {'target': 'https://website.attaieproperties.com', 'branch': 'feature/customer-android-production-prep-20261128', 'checks': checks, 'screenshots': screens, 'artifacts': artifacts, 'hostedDeploymentVerified': False, 'physicalDeviceVerified': False, 'releaseSigningVerified': False}
(verification / 'delivery.json').write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
(verification / 'regression-results.json').write_text((validation / 'final-regression-results.json').read_text(), encoding='utf-8')
print(json.dumps({'checks':len(checks), 'screenshots':sum(screens.values()), 'artifacts':len(artifacts)}))
