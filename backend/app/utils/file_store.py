"""Optional database mirror for dataset files.

Serverless hosts (e.g. Vercel) give each instance a temporary, unshared disk.
When ``Settings.database_file_storage`` is on, every file written under the
storage directory is also saved to the ``stored_files`` table, and a file that
is missing locally is restored from there before it is read. Locally and in
Docker the setting is off and these helpers only touch the filesystem.
"""

from __future__ import annotations

import logging
import os
from pathlib import Path

from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.models.stored_file import StoredFile

logger = logging.getLogger(__name__)


def _key(path: Path, settings: Settings) -> str:
    return path.resolve().relative_to(settings.storage_dir.resolve()).as_posix()


def _write_local(path: Path, content: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temp_path = path.with_suffix(path.suffix + ".tmp")
    temp_path.write_bytes(content)
    os.replace(temp_path, path)


def save(db: Session, path: Path, content: bytes, settings: Settings) -> None:
    """Write ``content`` to ``path`` and, if enabled, stage a database copy.

    The database row joins the caller's transaction, so it commits or rolls back
    together with the dataset metadata.
    """
    _write_local(path, content)
    if settings.database_file_storage:
        db.merge(StoredFile(key=_key(path, settings), content=content, size=len(content)))


def remove(db: Session, paths: list[Path], settings: Settings) -> None:
    """Stage deletion of the database copies of ``paths`` (local files are untouched)."""
    if settings.database_file_storage and paths:
        keys = [_key(path, settings) for path in paths]
        db.execute(delete(StoredFile).where(StoredFile.key.in_(keys)))


def ensure_local(path: Path, settings: Settings) -> None:
    """Restore ``path`` from the database when it is missing on this instance."""
    if path.exists() or not settings.database_file_storage:
        return
    from app.db.session import SessionLocal

    with SessionLocal() as session:
        row = session.get(StoredFile, _key(path, settings))
        if row is None:
            return
        _write_local(path, row.content)
        logger.info("Restored %s from database storage (%s bytes)", row.key, row.size)
