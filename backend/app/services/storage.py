import os
import uuid
import shutil
from typing import Tuple
from fastapi import UploadFile, HTTPException, status
from app.core.config import settings

ALLOWED_EXTENSIONS = {
    ".pdf": "application/pdf",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".ppt": "application/vnd.ms-powerpoint",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
}

MAX_FILE_SIZE_BYTES = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024  # 50MB default


def get_file_extension(filename: str) -> str:
    _, ext = os.path.splitext(filename.lower())
    return ext


def validate_file(filename: str, content_type: str | None = None) -> str:
    """Validates that file extension is supported and safe."""
    ext = get_file_extension(filename)
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file format '{ext}'. Allowed formats: PDF, DOC, DOCX, PPT, PPTX, PNG, JPG."
        )
    return ext


def save_upload_file(upload_file: UploadFile) -> Tuple[str, str, int, str]:
    """
    Saves an uploaded file to secure storage directory with a collision-proof UUID filename.
    Returns: (stored_name, full_file_path, file_size_in_bytes, mime_type)
    """
    ext = validate_file(upload_file.filename or "document")
    
    # Generate unique stored filename
    stored_name = f"{uuid.uuid4().hex}{ext}"
    storage_dir = settings.UPLOAD_DIR
    os.makedirs(storage_dir, exist_ok=True)
    full_path = os.path.join(storage_dir, stored_name)

    # Stream write to disk while monitoring size
    file_size = 0
    try:
        with open(full_path, "wb") as buffer:
            while chunk := upload_file.file.read(1024 * 1024):  # 1MB chunks
                file_size += len(chunk)
                if file_size > MAX_FILE_SIZE_BYTES:
                    # Clean up partial file and reject
                    buffer.close()
                    if os.path.exists(full_path):
                        os.remove(full_path)
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB}MB."
                    )
                buffer.write(chunk)
    finally:
        upload_file.file.close()

    mime_type = upload_file.content_type or ALLOWED_EXTENSIONS.get(ext, "application/octet-stream")
    return stored_name, full_path, file_size, mime_type


def delete_file(file_path: str) -> bool:
    """Safely removes file from disk if it exists."""
    try:
        if os.path.exists(file_path):
            os.remove(file_path)
            return True
    except Exception:
        pass
    return False
