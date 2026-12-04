"""Scan tracked text without ever printing matching credential values."""
import json
import re
import subprocess
from pathlib import Path

patterns = {
    'private_key': r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----',
    'groq_key': r'\bgsk_[A-Za-z0-9]{30,}\b',
    'nvidia_key': r'\bnvapi-[A-Za-z0-9_-]{30,}\b',
    'clerk_secret': r'\bsk_(?:live|test)_[A-Za-z0-9]{20,}\b',
    'webhook_secret': r'\bwhsec_[A-Za-z0-9+/=]{24,}\b',
}
findings = []
files = subprocess.check_output(['git', 'ls-files', '-z']).decode().split('\0')
for filename in filter(None, files):
    try:
        content = Path(filename).read_text()
    except (OSError, UnicodeError):
        continue
    for kind, pattern in patterns.items():
        for match in re.finditer(pattern, content):
            findings.append({'file': filename, 'line': content.count('\n', 0, match.start()) + 1, 'kind': kind})
print(json.dumps({'tracked_files_checked': len(files) - 1, 'potential_findings': findings}))
raise SystemExit(bool(findings))
