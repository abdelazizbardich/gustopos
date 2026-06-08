from datetime import date, timedelta
from decimal import Decimal
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Product
from app.models.reservation import Reservation
from app import crud

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/dashboard")
def get_dashboard(db: Session = Depends(get_db), _=Depends(get_current_user)):
    today = date.today()
    active_statuses = [OrderStatus.new, OrderStatus.confirmed, OrderStatus.preparing, OrderStatus.ready]

    return {
        "orders_today": crud.count_orders(db, for_date=today),
        "active_orders": sum(crud.count_orders(db, status=s) for s in active_statuses),
        "reservations_today": crud.count_reservations(db, for_date=today),
        "revenue_today": float(crud.get_revenue(db, for_date=today)),
        "revenue_total": float(crud.get_revenue(db)),
    }


@router.get("/sales/daily")
def get_daily_sales(days: int = 30, db: Session = Depends(get_db), _=Depends(get_current_user)):
    result = (
        db.query(
            func.date(Order.created_at).label("day"),
            func.count(Order.id).label("orders"),
            func.sum(Order.total_amount).label("revenue"),
        )
        .filter(
            Order.status.notin_([OrderStatus.cancelled]),
            func.date(Order.created_at) >= date.today() - timedelta(days=days),
        )
        .group_by(func.date(Order.created_at))
        .order_by(func.date(Order.created_at))
        .all()
    )
    return [{"date": str(r.day), "orders": r.orders, "revenue": float(r.revenue or 0)} for r in result]


@router.get("/products/top")
def get_top_products(limit: int = 10, db: Session = Depends(get_db), _=Depends(get_current_user)):
    result = (
        db.query(
            Product.id,
            Product.name,
            func.sum(OrderItem.quantity).label("total_sold"),
            func.sum(OrderItem.subtotal).label("total_revenue"),
        )
        .join(OrderItem, OrderItem.product_id == Product.id)
        .join(Order, Order.id == OrderItem.order_id)
        .filter(Order.status.notin_([OrderStatus.cancelled]))
        .group_by(Product.id, Product.name)
        .order_by(desc("total_sold"))
        .limit(limit)
        .all()
    )
    return [
        {"id": r.id, "name": r.name, "total_sold": int(r.total_sold or 0), "total_revenue": float(r.total_revenue or 0)}
        for r in result
    ]
