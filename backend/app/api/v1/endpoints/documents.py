import os
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Query, Header
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import decode_access_token
from app.models.user import User, UserRole
from app.models.document import Document, DocumentStatus
from app.schemas.document import DocumentOut, DocumentUploadResponse, PhotoGridRequest
from app.api.deps import get_current_active_user
from app.services.storage import save_upload_file, delete_file
from app.services.pdf_analyzer import analyze_document_file
from app.services.image_grid import create_photo_grid_sheet

router = APIRouter()


@router.post("/upload", response_model=DocumentUploadResponse, status_code=status.HTTP_201_CREATED)
def upload_documents(
    files: List[UploadFile] = File(..., description="Single or multiple documents to upload"),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Upload one or more documents (PDF, DOC, DOCX, PPT, PPTX, PNG, JPG).
    Stores them securely, analyzes total pages, and detects B&W/color per page.
    """
    if not files:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No files provided for upload."
        )

    saved_documents: List[Document] = []
    previews_dir = os.path.join(settings.UPLOAD_DIR, "previews")

    for file in files:
        filename = file.filename or "uploaded_document"
        stored_name, file_path, file_size, mime_type = save_upload_file(file)

        ext = os.path.splitext(filename)[1].lower()
        total_pages = 1
        bw_count = 1
        color_count = 0
        page_details = []
        preview_path = None
        doc_status = DocumentStatus.UPLOADED

        if ext in [".pdf", ".png", ".jpg", ".jpeg"]:
            try:
                analysis = analyze_document_file(file_path, previews_dir, stored_name)
                total_pages = analysis["total_pages"]
                bw_count = analysis["bw_pages_count"]
                color_count = analysis["color_pages_count"]
                page_details = analysis["page_details"]
                preview_path = analysis["preview_path"]
                doc_status = DocumentStatus.ANALYZED
            except Exception as e:
                print(f"[!] Error analyzing document {filename}: {e}")
                total_pages = 1
                bw_count = 1

        # Create Document record
        doc = Document(
            user_id=current_user.id,
            original_name=filename,
            stored_name=stored_name,
            file_path=file_path,
            file_size=file_size,
            mime_type=mime_type,
            status=doc_status,
            total_pages=total_pages,
            bw_pages_count=bw_count,
            color_pages_count=color_count,
            page_details=page_details,
            preview_path=preview_path
        )
        db.add(doc)
        saved_documents.append(doc)

    db.commit()
    for doc in saved_documents:
        db.refresh(doc)

    return DocumentUploadResponse(
        message=f"Successfully uploaded and analyzed {len(saved_documents)} document(s).",
        documents=[DocumentOut.model_validate(doc) for doc in saved_documents]
    )


@router.post("/create-photo-grid", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
def create_photo_grid(
    grid_in: PhotoGridRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Combines uploaded photos into an MS Word / Canva style A4 printable sheet
    (e.g. 1, 2, 4, 6, 8, 9, 12, or 16 photos per page) with proportional scaling and cut lines.
    """
    if not grid_in.document_ids:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No document IDs specified.")

    docs = db.query(Document).filter(
        Document.id.in_(grid_in.document_ids),
        Document.user_id == current_user.id
    ).all()
    if not docs:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Specified photos not found.")

    # Collect source file paths (preserve order)
    docs_map = {d.id: d for d in docs}
    photo_paths = []
    for d_id in grid_in.document_ids:
        if d_id in docs_map and os.path.exists(docs_map[d_id].file_path):
            photo_paths.append(docs_map[d_id].file_path)

    if not photo_paths:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No valid photo files found on disk.")

    # Destination paths
    stored_name = f"grid_{uuid.uuid4().hex}.pdf"
    output_pdf_path = os.path.join(settings.UPLOAD_DIR, stored_name)
    previews_dir = os.path.join(settings.UPLOAD_DIR, "previews")

    try:
        create_photo_grid_sheet(
            image_paths=photo_paths,
            output_pdf_path=output_pdf_path,
            layout=grid_in.layout,
            margin_type=grid_in.margin_type,
            show_cut_lines=grid_in.show_cut_lines,
            orientation=grid_in.orientation,
            repeat_to_fill=grid_in.repeat_to_fill
        )
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Grid generation failed: {str(e)}")

    # Analyze generated A4 PDF
    analysis = analyze_document_file(output_pdf_path, previews_dir, stored_name)
    file_size = os.path.getsize(output_pdf_path)

    # Save as new document ready for printing
    doc_title = grid_in.output_title or f"Photo_Grid_{grid_in.layout}x.pdf"
    new_doc = Document(
        user_id=current_user.id,
        original_name=doc_title,
        stored_name=stored_name,
        file_path=output_pdf_path,
        file_size=file_size,
        mime_type="application/pdf",
        status=DocumentStatus.ANALYZED,
        total_pages=analysis["total_pages"],
        bw_pages_count=analysis["bw_pages_count"],
        color_pages_count=analysis["color_pages_count"],
        page_details=analysis["page_details"],
        preview_path=analysis["preview_path"]
    )
    db.add(new_doc)
    db.commit()
    db.refresh(new_doc)

    return DocumentOut.model_validate(new_doc)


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

    if doc.user_id != current_user.id and current_user.role not in [UserRole.ADMIN, UserRole.OPERATOR]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this document.")

    return doc


@router.get("/{document_id}/view")
@router.get("/{document_id}/download")
def download_document_file(
    document_id: str,
    token: Optional[str] = Query(None, description="Access token for browser tab navigation"),
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """
    Securely stream or view document file inline.
    Accepts token via Authorization header or ?token= query param for browser tab viewing.
    """
    raw_token = token
    if not raw_token and authorization and authorization.startswith("Bearer "):
        raw_token = authorization.split(" ")[1]

    if not raw_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token required to view document."
        )

    payload = decode_access_token(raw_token)
    if not payload or not payload.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token."
        )

    user_id = payload["sub"]
    user = db.query(User).filter(User.id == user_id, User.is_active == True).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found or deactivated."
        )

    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")

    if doc.user_id != user.id and user.role not in [UserRole.ADMIN, UserRole.OPERATOR]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this document.")

    if not os.path.exists(doc.file_path):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found on storage disk.")

    return FileResponse(
        path=doc.file_path,
        media_type=doc.mime_type,
        content_disposition_type="inline"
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

    delete_file(doc.file_path)
    if doc.preview_path:
        delete_file(doc.preview_path)

    db.delete(doc)
    db.commit()
    return {"message": "Document deleted successfully.", "id": document_id}
