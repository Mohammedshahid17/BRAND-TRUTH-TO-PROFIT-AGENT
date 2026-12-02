"""
storage.py – Local JSON file persistence for history records.
"""

import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path

DATA_DIR = Path(__file__).parent / "data"
HISTORY_FILE = DATA_DIR / "history.json"


def _load_history() -> list[dict]:
    if not HISTORY_FILE.exists():
        return []
    try:
        with open(HISTORY_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            if isinstance(data, list):
                return data
            return []
    except (json.JSONDecodeError, OSError):
        # Corrupted file — return empty list safely
        return []


def _save_history(records: list[dict]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with open(HISTORY_FILE, "w", encoding="utf-8") as f:
        json.dump(records, f, indent=2, ensure_ascii=False)


def get_all_history() -> list[dict]:
    return _load_history()


def get_history_by_id(record_id: str) -> dict | None:
    for r in _load_history():
        if r.get("id") == record_id:
            return r
    return None


def save_history_record(record: dict) -> dict:
    records = _load_history()
    record["id"] = str(uuid.uuid4())
    record["saved_at"] = datetime.now(timezone.utc).isoformat()
    records.append(record)
    _save_history(records)
    return record


def update_history_record(record_id: str, updates: dict) -> dict | None:
    records = _load_history()
    for i, r in enumerate(records):
        if r.get("id") == record_id:
            records[i].update(updates)
            records[i]["updated_at"] = datetime.now(timezone.utc).isoformat()
            _save_history(records)
            return records[i]
    return None


def delete_history_record(record_id: str) -> bool:
    records = _load_history()
    new_records = [r for r in records if r.get("id") != record_id]
    if len(new_records) == len(records):
        return False
    _save_history(new_records)
    return True
