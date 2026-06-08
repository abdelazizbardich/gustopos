from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.order import OrderCreate, OrderUpdate, OrderOut
from app.models.order import OrderStatus
from app.api.deps import get_current_user
from app import crud

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.get("", response_model=List[OrderOut], dependencies=[Depends(get_current_user)])
def list_orders(
    skip: int = 0,
    limit: int = 50,
    status: Optional[OrderStatus] = None,
    customer_id: Optional[int] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    db: Session = Depends(get_db),
):
    return crud.get_orders(db, skip=skip, limit=limit, status=status,
                           customer_id=customer_id, date_from=date_from, date_to=date_to)


@router.post("", response_model=OrderOut)
def create_order(order_in: OrderCreate, db: Session = Depends(get_db)):
    customer = crud.get_customer(db, order_in.customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return crud.create_order(db, order_in)


@router.get("/{order_id}", response_model=OrderOut, dependencies=[Depends(get_current_user)])
def get_order(order_id: int, db: Session = Depends(get_db)):
    order = crud.get_order(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.put("/{order_id}/status", response_model=OrderOut, dependencies=[Depends(get_current_user)])
def update_order_status(order_id: int, order_in: OrderUpdate, db: Session = Depends(get_db)):
    order = crud.get_order(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order_in.status is None:
        raise HTTPException(status_code=400, detail="Status is required")
    return crud.update_order_status(db, order, order_in.status)
