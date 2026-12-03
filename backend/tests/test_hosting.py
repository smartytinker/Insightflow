"""Serverless hosting support: database file mirror and the demo reset endpoint."""

from __future__ import annotations

from pathlib import Path

import pytest
from app.core.config import settings
from app.models.stored_file import StoredFile
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from tests.helpers import SAMPLE_CSV, upload


@pytest.fixture()
def mirrored():
    settings.database_file_storage = True
    yield
    settings.database_file_storage = False


def _stored_count(db) -> int:
    return int(db.scalar(select(func.count()).select_from(StoredFile)) or 0)


def test_files_are_not_mirrored_by_default(client: TestClient, db):
    upload(client, SAMPLE_CSV)
    assert _stored_count(db) == 0


def test_missing_upload_is_restored_from_database(client: TestClient, db, mirrored):
    dataset = upload(client, SAMPLE_CSV)["dataset"]
    assert _stored_count(db) == 1
    for path in settings.uploads_path.iterdir():
        path.unlink()  # simulate a fresh serverless instance

    preview = client.get(f"/api/v1/datasets/{dataset['id']}/preview?limit=3")
    assert preview.status_code == 200
    assert len(preview.json()["rows"]) == 3


def test_cleaned_copy_is_mirrored_and_restored(client: TestClient, db, mirrored):
    dataset_id = upload(client, SAMPLE_CSV)["dataset"]["id"]
    cleaned = client.post(f"/api/v1/datasets/{dataset_id}/clean", json={"drop_duplicates": True})
    assert cleaned.status_code == 200
    assert _stored_count(db) == 2
    for directory in (settings.uploads_path, settings.processed_path):
        for path in Path(directory).iterdir():
            path.unlink()

    export = client.get(f"/api/v1/datasets/{dataset_id}/report/dataset.csv")
    assert export.status_code == 200
    assert export.content.count(b"\n") == 11  # header + 10 de-duplicated rows
    profile = client.get(f"/api/v1/datasets/{dataset_id}/profile?refresh=true")
    assert profile.status_code == 200


def test_delete_removes_database_copies(client: TestClient, db, mirrored):
    dataset_id = upload(client, SAMPLE_CSV)["dataset"]["id"]
    assert client.delete(f"/api/v1/datasets/{dataset_id}").status_code == 204
    db.expire_all()
    assert _stored_count(db) == 0


def test_demo_reset_is_hidden_without_token(client: TestClient):
    assert client.get("/internal/demo/reset").status_code == 404
    assert "/internal/demo/reset" not in client.get("/openapi.json").json()["paths"]


@pytest.mark.parametrize("header", [None, "Bearer wrong", "secret-token"])
def test_demo_reset_rejects_bad_tokens(client: TestClient, header):
    settings.demo_reset_token = "secret-token"
    try:
        headers = {"Authorization": header} if header else {}
        assert client.get("/internal/demo/reset", headers=headers).status_code == 401
    finally:
        settings.demo_reset_token = None


def test_demo_reset_reseeds_samples(client: TestClient):
    upload(client, SAMPLE_CSV)
    settings.demo_reset_token = "secret-token"
    try:
        response = client.post(
            "/internal/demo/reset", headers={"Authorization": "Bearer secret-token"}
        )
    finally:
        settings.demo_reset_token = None
    assert response.status_code == 200
    assert response.json()["sample_datasets"] == 2
    names = {item["original_filename"] for item in client.get("/api/v1/datasets").json()["items"]}
    assert names == {"sales.csv", "marketing_campaigns.csv"}


def test_detail_reports_original_columns_after_cleaning(client: TestClient):
    csv = "Customer Name,Order Value\nA,1\nB,2\nB,2\n"
    dataset_id = upload(client, csv)["dataset"]["id"]
    before = client.get(f"/api/v1/datasets/{dataset_id}").json()
    assert before["original_columns"] == ["Customer Name", "Order Value"]
    client.post(f"/api/v1/datasets/{dataset_id}/clean", json={"column_case": "snake"})
    after = client.get(f"/api/v1/datasets/{dataset_id}").json()
    assert [c["name"] for c in after["columns"]] == ["customer_name", "order_value"]
    assert after["original_columns"] == ["Customer Name", "Order Value"]
