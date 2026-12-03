"""Database copy of dataset files for hosts without a persistent disk."""

from __future__ import annotations

from sqlalchemy import Integer, LargeBinary, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class StoredFile(TimestampMixin, Base):
    """Raw bytes of an uploaded or cleaned CSV, keyed by its storage-relative path.

    Only written when ``Settings.database_file_storage`` is enabled (serverless
    deployments). The local file remains the working copy; this row lets a fresh
    instance rebuild it on demand.
    """

    __tablename__ = "stored_files"

    key: Mapped[str] = mapped_column(String(512), primary_key=True)
    content: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
    size: Mapped[int] = mapped_column(Integer, nullable=False)
