"""Hosted-demo maintenance endpoint (not part of the public API schema).

Vercel Cron calls ``GET /internal/demo/reset`` with ``Authorization: Bearer
$CRON_SECRET``. Without a configured token the route does not exist (404).
"""

from __future__ import annotations

import hmac

from fastapi import APIRouter, Header, HTTPException, status

from app.core.config import settings

router = APIRouter(prefix="/internal/demo", include_in_schema=False)


def _authorise(authorization: str | None) -> None:
    token = settings.demo_reset_token
    if not token:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not Found")
    if not authorization or not hmac.compare_digest(authorization, f"Bearer {token}"):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unauthorized")


@router.api_route("/reset", methods=["GET", "POST"])
def reset_demo(authorization: str | None = Header(default=None)) -> dict:
    """Wipe uploaded data and reseed the bundled sample datasets."""
    _authorise(authorization)
    from app.db.bootstrap import reset_demo_data

    return {"status": "reset", "sample_datasets": reset_demo_data()}
