#!/usr/bin/env python3
"""TE Station — Local Read-Write Studio Server.

Serves the built TE Station UI locally on 127.0.0.1 and exposes:
  - GET  /api/status        -> confirms editable local server is active
  - POST /api/save-records  -> backs up data/anisotropic_te_records.json, writes updated
                               records to disk, and runs build_fair_package.py to sync
                               data/, source/data/, and public/data/.

Usage:
  python tools/edit_server.py            # auto-picks an available local port (default 18080)
  python tools/edit_server.py --port 18088
"""
from __future__ import annotations

import argparse
import datetime
import json
import os
import shutil
import subprocess
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RECORDS_PATH = os.path.join(ROOT, "data", "anisotropic_te_records.json")
UI_LABELS_PATH = os.path.join(ROOT, "data", "ui_labels.json")
BACKUP_DIR = os.path.join(ROOT, "tools", ".edit_backups")
BUILDER_SCRIPT = os.path.join(ROOT, "tools", "build_fair_package.py")


def sync_data_to_public() -> None:
    pub_dir = os.path.join(ROOT, "public")
    if not os.path.isdir(pub_dir):
        return
    for sub in ("data", "schema", "metadata"):
        src = os.path.join(ROOT, sub)
        dst = os.path.join(pub_dir, sub)
        if os.path.isdir(src):
            shutil.copytree(src, dst, dirs_exist_ok=True)


class EditableTEStationHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        # Prevent stale caching of edited bundle / JSON during local curation
        if self.path.startswith("/data/") or self.path.startswith("/api/"):
            self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def _send_json(self, status_code: int, payload: dict) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        if self.path.split("?", 1)[0] == "/api/status":
            rec_count = None
            try:
                with open(RECORDS_PATH, "r", encoding="utf-8") as f:
                    rec_count = len(json.load(f))
            except Exception:
                pass
            self._send_json(200, {
                "editable": True,
                "root": ROOT,
                "record_count": rec_count,
            })
            return
        super().do_GET()

    def do_POST(self):
        endpoint = self.path.split("?", 1)[0]
        if endpoint not in ("/api/save-records", "/api/save-ui-labels"):
            self._send_json(404, {"ok": False, "error": "Unknown API endpoint"})
            return

        try:
            content_len = int(self.headers.get("Content-Length", "0"))
            if content_len <= 0 or content_len > 50 * 1024 * 1024:
                self._send_json(400, {"ok": False, "error": "Invalid request body size"})
                return
            body = self.rfile.read(content_len)
            payload = json.loads(body.decode("utf-8"))
            ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
            os.makedirs(BACKUP_DIR, exist_ok=True)

            if endpoint == "/api/save-ui-labels":
                ui_labels = payload.get("ui_labels") if isinstance(payload, dict) else None
                if not isinstance(ui_labels, dict):
                    self._send_json(400, {"ok": False, "error": "Payload must contain ui_labels object"})
                    return
                normalized = {
                    "zh": ui_labels.get("zh") if isinstance(ui_labels.get("zh"), dict) else {},
                    "en": ui_labels.get("en") if isinstance(ui_labels.get("en"), dict) else {},
                }
                if os.path.exists(UI_LABELS_PATH):
                    shutil.copy2(UI_LABELS_PATH, os.path.join(BACKUP_DIR, f"ui_labels_{ts}.json"))
                with open(UI_LABELS_PATH, "w", encoding="utf-8") as f:
                    json.dump(normalized, f, ensure_ascii=False, indent=2)
                proc = subprocess.run(
                    [sys.executable, BUILDER_SCRIPT],
                    cwd=ROOT,
                    capture_output=True,
                    text=True,
                    timeout=120,
                )
                if proc.returncode != 0:
                    self._send_json(500, {
                        "ok": False,
                        "error": f"build_fair_package.py failed: {proc.stderr.strip() or proc.stdout.strip()}",
                    })
                    return
                sync_data_to_public()
                total_lbls = len(normalized["zh"]) + len(normalized["en"])
                self._send_json(200, {
                    "ok": True,
                    "label_count": total_lbls,
                    "backup_timestamp": ts,
                })
                return

            records = payload.get("records") if isinstance(payload, dict) else payload
            if not isinstance(records, list):
                self._send_json(400, {"ok": False, "error": "Payload must contain a records list"})
                return

            # 1. Create timestamped safety backup
            if os.path.exists(RECORDS_PATH):
                shutil.copy2(RECORDS_PATH, os.path.join(BACKUP_DIR, f"anisotropic_te_records_{ts}.json"))

            # 2. Write updated records to data/anisotropic_te_records.json
            with open(RECORDS_PATH, "w", encoding="utf-8") as f:
                json.dump(records, f, ensure_ascii=False, indent=2)

            # 2b. Optionally save ui_labels alongside records if included
            ui_labels = payload.get("ui_labels") if isinstance(payload, dict) else None
            if isinstance(ui_labels, dict):
                normalized = {
                    "zh": ui_labels.get("zh") if isinstance(ui_labels.get("zh"), dict) else {},
                    "en": ui_labels.get("en") if isinstance(ui_labels.get("en"), dict) else {},
                }
                if os.path.exists(UI_LABELS_PATH):
                    shutil.copy2(UI_LABELS_PATH, os.path.join(BACKUP_DIR, f"ui_labels_{ts}.json"))
                with open(UI_LABELS_PATH, "w", encoding="utf-8") as f:
                    json.dump(normalized, f, ensure_ascii=False, indent=2)

            # 3. Rebuild FAIR CSVs, materials index, BibTeX, and te_station_bundle.js
            proc = subprocess.run(
                [sys.executable, BUILDER_SCRIPT],
                cwd=ROOT,
                capture_output=True,
                text=True,
                timeout=120,
            )
            if proc.returncode != 0:
                self._send_json(500, {
                    "ok": False,
                    "error": f"build_fair_package.py failed: {proc.stderr.strip() or proc.stdout.strip()}",
                })
                return

            # 4. Sync freshly built data/ into public/data/ as well
            sync_data_to_public()

            with open(RECORDS_PATH, "r", encoding="utf-8") as f:
                final_records = json.load(f)

            self._send_json(200, {
                "ok": True,
                "record_count": len(final_records),
                "backup_timestamp": ts,
            })
        except Exception as exc:
            self._send_json(500, {"ok": False, "error": str(exc)})


class ReusableThreadingHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True


def bind_available_server(host: str, preferred_port: int) -> tuple[ReusableThreadingHTTPServer, int]:
    candidates = [preferred_port] + [
        p for p in (18080, 18081, 18088, 28080, 38080, 8765, 8888, 0) if p != preferred_port
    ]
    last_err: OSError | None = None
    for idx, port in enumerate(candidates):
        try:
            server = ReusableThreadingHTTPServer((host, port), EditableTEStationHandler)
            actual_port = server.server_address[1]
            if idx > 0:
                print(
                    f"[Notice] Port {preferred_port} is unavailable on this system "
                    f"({last_err}); automatically switched to port {actual_port}."
                )
            return server, actual_port
        except OSError as exc:
            last_err = exc
            if idx == 0 and preferred_port != 0:
                continue
    raise RuntimeError(f"Failed to bind any local port on {host}: {last_err}")


def main() -> int:
    parser = argparse.ArgumentParser(description="TE Station Local Read-Write Studio Server")
    parser.add_argument("--host", default="127.0.0.1", help="Bind host (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=18080, help="Preferred bind port (default: 18080; auto-falls back if reserved)")
    args = parser.parse_args()

    server, actual_port = bind_available_server(args.host, args.port)
    print(f"TE Station Read-Write Studio Server running at http://{args.host}:{actual_port}/")
    print(f"Serving root: {ROOT}")
    print("Edits saved in the UI will update data/anisotropic_te_records.json and rebuild FAIR CSV/JSON/bundle.")
    print("Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down edit server.")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
