"""Vercel entry point: serves the FastAPI backend as a Python function.

Vercel's disk is per-instance and temporary, so dataset files live under /tmp
with a copy in PostgreSQL (see app/utils/file_store.py). The schema is migrated
and the sample datasets seeded on cold start.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parent.parent / "backend"
sys.path.insert(0, str(BACKEND))

os.environ.setdefault("STORAGE_DIR", "/tmp/insightflow")
# Without an attached Postgres database, fall back to a per-instance SQLite file so the
# demo still runs (data is then neither shared between instances nor durable).
os.environ.setdefault("DATABASE_URL", "sqlite:////tmp/insightflow/insightflow.db")
os.environ.setdefault("DATABASE_FILE_STORAGE", "true")
os.environ.setdefault("SEED_SAMPLE_DATA", "true")
# The hosted demo may share its Postgres database with another app (e.g. ClaimFlow),
# so keep Alembic's bookkeeping in a table of its own.
os.environ.setdefault("ALEMBIC_VERSION_TABLE", "insightflow_alembic_version")
# Vercel rejects request bodies above 4.5 MB, so cap uploads below that.
os.environ.setdefault("MAX_UPLOAD_SIZE_MB", "4")

from app.db.bootstrap import prepare_database  # noqa: E402
from app.main import app  # noqa: E402

prepare_database()

__all__ = ["app"]
