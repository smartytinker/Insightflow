"""Schema migration and sample-data seeding for hosted (serverless) deployments.

Docker runs ``alembic upgrade head`` from its entrypoint. On Vercel there is no
entrypoint, so the function calls :func:`prepare_database` on cold start. A
PostgreSQL advisory lock keeps concurrent cold starts from racing.
"""

from __future__ import annotations

import logging
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

from sqlalchemy import text

from app.core.config import REPO_ROOT, settings
from app.db.session import SessionLocal, engine

logger = logging.getLogger(__name__)

BACKEND_ROOT = REPO_ROOT / "backend"
SAMPLE_DATA_DIR = REPO_ROOT / "sample_data"
SAMPLE_FILES = ("sales.csv", "marketing_campaigns.csv")
_LOCK_ID = 7_310_442


@contextmanager
def _bootstrap_lock() -> Iterator[None]:
    if engine.dialect.name != "postgresql":
        yield
        return
    with engine.connect() as connection:
        connection.execute(text("SELECT pg_advisory_lock(:id)"), {"id": _LOCK_ID})
        try:
            yield
        finally:
            connection.execute(text("SELECT pg_advisory_unlock(:id)"), {"id": _LOCK_ID})
            connection.commit()


def _migrate() -> None:
    from alembic import command
    from alembic.config import Config

    # No ini file: alembic's fileConfig() would disable the application's loggers.
    config = Config()
    config.set_main_option("script_location", str(BACKEND_ROOT / "migrations"))
    command.upgrade(config, "head")


def seed_samples() -> int:
    """Upload the bundled sample CSVs if the database holds no datasets."""
    from app.repositories.dataset_repository import DatasetRepository
    from app.services.ingestion_service import IngestionService

    created = 0
    with SessionLocal() as db:
        if DatasetRepository(db).count() > 0:
            return 0
        service = IngestionService(db, settings)
        for name in SAMPLE_FILES:
            path: Path = SAMPLE_DATA_DIR / name
            if path.is_file():
                service.upload(name, path.read_bytes(), "text/csv")
                created += 1
    logger.info("Seeded %s sample dataset(s)", created)
    return created


def prepare_database() -> None:
    """Bring the schema to head and optionally seed sample datasets."""
    settings.ensure_directories()
    with _bootstrap_lock():
        _migrate()
        if settings.seed_sample_data:
            seed_samples()


def reset_demo_data() -> int:
    """Delete every dataset (and its files) and reseed the samples."""
    import app.models  # noqa: F401
    from app.db.base import Base

    with _bootstrap_lock():
        with engine.begin() as connection:
            for table in reversed(Base.metadata.sorted_tables):
                connection.execute(table.delete())
        for directory in (settings.uploads_path, settings.processed_path):
            for path in directory.glob("*"):
                path.unlink(missing_ok=True)
        return seed_samples()
