from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.category import CategoryCreate, CategoryUpdate, CategoryOut
from app.api.deps import get_current_user
from app import crud

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("", response_model=List[CategoryOut])
def list_categories(
    skip: int = 0,
    limit: int = 100,
    active_only: bool = False,
    db: Session = Depends(get_db),
):
    categories = crud.get_categories(db, skip=skip, limit=limit, active_only=active_only)
    result = []
    for cat in categories:
        out = CategoryOut.model_validate(cat)
        out.product_count = len(cat.products)
        result.append(out)
    return result


@router.post("", response_model=CategoryOut, dependencies=[Depends(get_current_user)])
def create_category(category_in: CategoryCreate, db: Session = Depends(get_db)):
    return crud.create_category(db, category_in)


@router.get("/{category_id}", response_model=CategoryOut)
def get_category(category_id: int, db: Session = Depends(get_db)):
    category = crud.get_category(db, category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.put("/{category_id}", response_model=CategoryOut, dependencies=[Depends(get_current_user)])
def update_category(category_id: int, category_in: CategoryUpdate, db: Session = Depends(get_db)):
    category = crud.get_category(db, category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return crud.update_category(db, category, category_in)


@router.delete("/{category_id}", dependencies=[Depends(get_current_user)])
def delete_category(category_id: int, db: Session = Depends(get_db)):
    category = crud.get_category(db, category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    crud.delete_category(db, category)
    return {"detail": "Category deleted"}
