import os
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User, UserRole
from app.models.document import Document, DocumentStatus
from app.schemas.document import DocumentOut, DocumentUploadResponse
from app.api.deps import get_current_active_user
from app.services.storage import save_upload_file, delete_file

router = APIRouter()


@router.post("/upload", response_model=DocumentUploadResponse, status_code=status.HTTP_201_CREATED)
def upload_documents(
    files: List[UploadFile] = File(..., description="Single or multiple documents to upload"),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Upload one or more documents (PDF, DOC, DOCX, PPT, PPTX, PNG, JPG).
    Stores them securely with UUID names and registers records for analysis.
    """
    if not files:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No files provided for upload."
        )

    saved_documents: List[Document] = []

    for file in files:
        filename = file.filename or "uploaded_document"
        stored_name, file_path, file_size, mime_type = save_upload_file(file)

        # Create Document record
        doc = Document(
            user_id=current_user.id,
            original_name=filename,
            stored_name=stored_name,
            file_path=file_path,
            file_size=file_size,
            mime_type=mime_type,
            status=DocumentStatus.UPLOADED,
            total_pages=0,
            bw_pages_count=0,
            color_pages_count=0
        )
        db.add(doc)
        saved_documents.append(doc)

    db.commit()
    for doc in saved_documents:
        db.refresh(doc)

    return DocumentUploadResponse(
        message=f"Successfully uploaded {len(saved_documents)} document(s).",
        documents=[DocumentOut.model_validate(doc) for doc in saved_documents]
    )


@router.get("/", response_model=List[DocumentOut])
def list_my_documents(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Retrieve all uploaded documents belonging to the authenticated student."""
    docs = db.query(Document).filter(
        Document.user_id == current_user.id
    ).order_by(Document.created_at.desc()).all()
    return docs


@router.get("/{document_id}", response_model=DocumentOut)
def get_document(
    document_id: str,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Retrieve details for a specific document."""
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")

    # Access check: owner or operator/admin
    if doc.user_id != current_user.id and current_user.role not in [UserRole.ADMIN, UserRole.OPERATOR]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this document.")

    return doc


@router.get("/{document_id}/download")
def download_document_file(
    document_id: str,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Securely stream or preview document file."""
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")

    if doc.user_id != current_user.id and current_user.role not in [UserRole.ADMIN, UserRole.OPERATOR]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this document.")

    if not os.path.exists(doc.file_path):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found on storage disk.")

    return FileResponse(
        path=doc.file_path,
        filename=doc.original_name,
        media_type=doc.mime_type
    )


@router.delete("/{document_id}", status_code=status.HTTP_200_OK)
def delete_document(
    document_id: str,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Delete a document record and purge its physical file from disk."""
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")

    if doc.user_id != current_user.id and current_user.role not in [UserRole.ADMIN]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to delete this document.")

    # Remove file on disk
    delete_file(doc.file_path)

    db.delete(doc)
    db.commit()
    return {"message": "Document deleted successfully.", "id": document_id}
