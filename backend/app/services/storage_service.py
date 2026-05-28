from uuid import uuid4

from supabase import create_client

from app.config import settings


class StorageService:
    def __init__(self) -> None:
        self.client = create_client(settings.supabase_url, settings.supabase_service_role_key)
        self.bucket = settings.supabase_storage_bucket
        self._bucket_ready = False

    def _ensure_bucket(self) -> None:
        if self._bucket_ready:
            return
        buckets = self.client.storage.list_buckets()
        ids = {b.id for b in buckets}
        if self.bucket not in ids:
            self.client.storage.create_bucket(self.bucket, options={"public": True})
        self._bucket_ready = True

    def upload_attachment(self, filename: str, content: bytes, content_type: str) -> str:
        self._ensure_bucket()
        safe_name = filename.replace(" ", "_")
        object_path = f"documents/{uuid4()}-{safe_name}"
        self.client.storage.from_(self.bucket).upload(
            object_path,
            content,
            file_options={"content-type": content_type, "upsert": "false"},
        )
        return self.client.storage.from_(self.bucket).get_public_url(object_path)
