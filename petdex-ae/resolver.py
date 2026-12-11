#!/usr/bin/env python3
"""Resolve and verify æ:///petdex from a checkout.

The URI is the address. This checkout is the transport. A browser has no native
æ:// handler; resolver.js provides the same mapping in the page.

Usage:
    python resolver.py list
    python resolver.py resolve æ:///petdex/asimov-pet
    python resolver.py resolve æ:///petdex/asimov-pet/pet.json
    python resolver.py verify asimov-pet
    python resolver.py doctor
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent
NS = "æ:///petdex"
MANIFEST = ROOT / "manifest.json"


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def load_manifest() -> dict[str, Any]:
    if not MANIFEST.is_file():
        raise SystemExit(f"REFUSED: missing manifest: {MANIFEST}")
    m = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if m.get("schema") != "ae/petdex/1":
        raise SystemExit(f"REFUSED: manifest schema {m.get('schema')!r} != ae/petdex/1")
    if m.get("namespace") != NS:
        raise SystemExit(f"REFUSED: manifest namespace {m.get('namespace')!r} != {NS}")
    return m


def find_pet(slug: str) -> dict[str, Any]:
    m = load_manifest()
    for pet in m.get("pets", []):
        if pet.get("slug") == slug:
            return pet
    raise SystemExit(f"REFUSED: unknown pet {slug!r}")


def resolve(uri: str) -> dict[str, Any]:
    if uri == NS:
        m = load_manifest()
        return {"uri": uri, "kind": "namespace", "namespace": NS,
                "pets": m.get("pets", [])}

    prefix = NS + "/"
    if not uri.startswith(prefix):
        raise SystemExit(f"REFUSED: not a petdex URI: {uri}")

    parts = [p for p in uri[len(prefix):].split("/") if p]
    if not parts:
        raise SystemExit("REFUSED: empty slug")
    slug = parts[0]
    pet = find_pet(slug)

    pet_path = ROOT / pet["pet"]
    sheet_path = ROOT / pet["spritesheet"]
    if not pet_path.is_file():
        raise SystemExit(f"REFUSED: missing pet document: {pet_path}")
    if not sheet_path.is_file():
        raise SystemExit(f"REFUSED: missing spritesheet: {sheet_path}")

    doc = json.loads(pet_path.read_text(encoding="utf-8"))
    if doc.get("id") != slug:
        raise SystemExit(f"REFUSED: pet id {doc.get('id')!r} != slug {slug!r}")
    receipt_hash = doc.get("receipt", {}).get("spritesheet_sha256")
    if receipt_hash != pet["sha256"]:
        raise SystemExit(f"REFUSED: pet receipt hash != manifest for {slug}")

    actual = sha256(sheet_path)
    if actual != pet["sha256"]:
        raise SystemExit(f"REFUSED: spritesheet hash {actual} != {pet['sha256']}")

    if len(parts) == 1 or parts[1] not in ("pet.json", "spritesheet.webp"):
        return {
            "uri": uri,
            "slug": slug,
            "kind": "pet",
            "pet": doc,
            "spritesheet": str(sheet_path.relative_to(ROOT)),
            "bytes": sheet_path.stat().st_size,
            "sha256": actual,
            "verified": True,
        }
    if parts[1] == "pet.json":
        return {"uri": uri, "slug": slug, "kind": "pet.json", "pet": doc}
    return {
        "uri": uri,
        "slug": slug,
        "kind": "spritesheet.webp",
        "bytes": sheet_path.stat().st_size,
        "sha256": actual,
        "verified": True,
    }


def verify(slug: str) -> bool:
    pet = find_pet(slug)
    sheet = ROOT / pet["spritesheet"]
    if not sheet.is_file():
        print(f"FAIL {slug}: missing {pet['spritesheet']}")
        return False
    actual = sha256(sheet)
    if actual != pet["sha256"]:
        print(f"FAIL {slug}: hash {actual} != {pet['sha256']}")
        return False
    doc = json.loads((ROOT / pet["pet"]).read_text(encoding="utf-8"))
    if doc.get("receipt", {}).get("spritesheet_sha256") != pet["sha256"]:
        print(f"FAIL {slug}: pet receipt mismatch")
        return False
    print(f"PASS {slug}: {pet['bytes'] if 'bytes' in pet else sheet.stat().st_size} bytes · {actual}")
    return True


def doctor() -> int:
    m = load_manifest()
    ok = True
    print(f"{NS} · {len(m.get('pets', []))} pet(s)")
    for pet in m.get("pets", []):
        ok = verify(pet["slug"]) and ok
    print("PASS" if ok else "REFUSED")
    return 0 if ok else 1


def main() -> int:
    ap = argparse.ArgumentParser(prog="resolver.py")
    sub = ap.add_subparsers(dest="cmd", required=True)

    sub.add_parser("list", help="list the manifest")

    p_res = sub.add_parser("resolve", help="resolve a URI")
    p_res.add_argument("uri")

    p_ver = sub.add_parser("verify", help="verify one pet")
    p_ver.add_argument("slug")

    sub.add_parser("doctor", help="verify every pet")

    a = ap.parse_args()
    if a.cmd == "list":
        m = load_manifest()
        print(json.dumps({"namespace": m["namespace"], "pets": m["pets"]},
                         indent=2, ensure_ascii=False))
        return 0
    if a.cmd == "resolve":
        print(json.dumps(resolve(a.uri), indent=2, ensure_ascii=False))
        return 0
    if a.cmd == "verify":
        return 0 if verify(a.slug) else 1
    if a.cmd == "doctor":
        return doctor()
    return 2


if __name__ == "__main__":
    sys.exit(main())