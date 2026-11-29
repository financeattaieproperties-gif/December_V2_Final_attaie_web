"""Index captured screenshots without changing their pixels."""
from pathlib import Path
import html

root = Path(__file__).resolve().parent.parent
base = root / "docs/verification/2026-11-28/screenshots"
files = sorted(base.rglob("*.png"))
cards = []
for image in files:
    relative = html.escape(image.relative_to(base).as_posix(), quote=True)
    cards.append(f'<a href="{relative}"><img loading="lazy" src="{relative}" alt="{relative}"><span>{relative}</span></a>')
style = "body{font:15px system-ui;background:#F6F8FA;color:#171A1F;margin:24px}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:20px}a{background:white;border:1px solid #ddd;border-radius:8px;padding:10px;color:#171A1F;text-decoration:none}img{width:100%;height:240px;object-fit:contain}span{display:block;overflow-wrap:anywhere;margin-top:8px}"
(base / "index.html").write_text(f'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>V2 screen verification</title><style>{style}</style><h1>V2 screen verification</h1><p>{len(files)} local fictional fixture screenshots. Hosted accounts and deployment require separate acceptance.</p><main>{"".join(cards)}</main></html>', encoding="utf-8")
print(f"Indexed {len(files)} captured screenshots.")
