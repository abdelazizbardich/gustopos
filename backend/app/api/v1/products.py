import os
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.config import settings
from app.schemas.product import ProductCreate, ProductUpdate, ProductOut
from app.api.deps import get_current_user
from app import crud

router = APIRouter(prefix="/products", tags=["Products"])

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}


@router.get("", response_model=List[ProductOut])
def list_products(
    skip: int = 0,
    limit: int = 100,
    category_id: Optional[int] = None,
    available_only: bool = False,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    return crud.get_products(db, skip=skip, limit=limit, category_id=category_id,
                             available_only=available_only, search=search)


@router.post("", response_model=ProductOut, dependencies=[Depends(get_current_user)])
def create_product(product_in: ProductCreate, db: Session = Depends(get_db)):
    return crud.create_product(db, product_in)


@router.get("/{product_id}", response_model=ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = crud.get_product(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.put("/{product_id}", response_model=ProductOut, dependencies=[Depends(get_current_user)])
def update_product(product_id: int, product_in: ProductUpdate, db: Session = Depends(get_db)):
    product = crud.get_product(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return crud.update_product(db, product, product_in)


@router.delete("/{product_id}", dependencies=[Depends(get_current_user)])
def delete_product(product_id: int, db: Session = Depends(get_db)):
    product = crud.get_product(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    crud.delete_product(db, product)
    return {"detail": "Product deleted"}


@router.post("/{product_id}/image", response_model=ProductOut, dependencies=[Depends(get_current_user)])
async def upload_product_image(
    product_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    product = crud.get_product(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, and WebP images are allowed")
    content = await file.read()
    if len(content) > settings.MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large (max 5MB)")
    ext = file.filename.rsplit(".", 1)[-1] if "." in file.filename else "jpg"
    filename = f"{uuid.uuid4()}.{ext}"
    upload_path = os.path.join(settings.UPLOAD_DIR, filename)
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    with open(upload_path, "wb") as f:
        f.write(content)
    image_url = f"/uploads/{filename}"
    return crud.update_product(db, product, ProductUpdate(image_url=image_url))
