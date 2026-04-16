from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from typing import Dict, Any, List, Optional
import uuid
from pypdf import PdfReader
import io

from ...models.documents import DocumentCreate, Document, DocumentSensitivity, DocumentType
from ...utils.ai_service import ai_service
from ..dependencies import get_permit_user, check_permission

router = APIRouter(
    prefix="/documents",
    tags=["documents"]
)

@router.post("/", response_model=Dict[str, Any])
async def upload_document(
    file: UploadFile = File(...),
    name: Optional[str] = Form(None),
    sensitivity: DocumentSensitivity = Form(DocumentSensitivity.INTERNAL),
    user: Dict[str, Any] = Depends(get_permit_user)
):
    """
    Upload a new document for processing and indexing.
    
    - Supported formats: PDF, TXT
    - Document will be processed and indexed for AI operations
    """
                                       
    await check_permission(
        user=user,
        action="upload",
        resource={"type": "document", "attributes": {"sensitivity": sensitivity}}
    )

    content = ""
    file_type = DocumentType.TXT           

    if file.filename:
        if file.filename.lower().endswith(".pdf"):
            file_type = DocumentType.PDF
                              
            file_content = await file.read()
            pdf = PdfReader(io.BytesIO(file_content))
            content = ""
            for page in pdf.pages:
                content += page.extract_text() + "\n\n"
        elif file.filename.lower().endswith(".txt"):
            file_type = DocumentType.TXT
            file_content = await file.read()
            content = file_content.decode("utf-8")
        elif file.filename.lower().endswith(".docx"):
            file_type = DocumentType.DOCX
                                                                         
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail="DOCX files are not yet supported"
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail=f"Unsupported file type: {file.filename}"
            )

    if not name and file.filename:
        name = file.filename
    elif not name:
        name = f"Document-{uuid.uuid4()}"

    doc_id, metadata = await ai_service.process_document(
        user=user,
        document_content=content,
        document_name=name,
        document_type=file_type,
        sensitivity=sensitivity
    )
    
    return {
        "id": doc_id,
        "name": name,
        "type": file_type,
        "sensitivity": sensitivity,
        "metadata": metadata
    }

@router.get("/", response_model=List[Dict[str, Any]])
async def list_documents(user: Dict[str, Any] = Depends(get_permit_user)):
    """
    List all documents the user has access to.
    """
                          
    doc_ids = ai_service.get_document_ids()

    accessible_docs = []
    
    for doc_id in doc_ids:
        doc = ai_service.get_document(doc_id)
        if not doc:
            continue

        try:
            await check_permission(
                user=user,
                action="read",
                resource={"type": "document", "id": doc_id}
            )

            doc_info = {k: v for k, v in doc.items() if k != "content"}
            accessible_docs.append(doc_info)
        except HTTPException:
                                                              
            pass
    
    return accessible_docs

@router.get("/{document_id}", response_model=Dict[str, Any])
async def get_document(
    document_id: str,
    include_content: bool = False,
    user: Dict[str, Any] = Depends(get_permit_user)
):
    """
    Get details about a specific document.
    
    - Set include_content=true to include the document text content
    """
                      
    doc = ai_service.get_document(document_id)
    
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document with ID {document_id} not found"
        )

    await check_permission(
        user=user,
        action="read",
        resource={"type": "document", "id": document_id}
    )

    if include_content:
        await check_permission(
            user=user,
            action="read_content",
            resource={
                "type": "document_content", 
                "attributes": {
                    "document_id": document_id,
                    "sensitivity": doc.get("sensitivity", "internal")
                }
            }
        )
    else:
                                                      
        doc = {k: v for k, v in doc.items() if k != "content"}
    
    return doc 