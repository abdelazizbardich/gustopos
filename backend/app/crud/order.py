from datetime import datetime, date
from decimal import Decimal
from typing import List, Optional
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, and_
from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Product
from app.schemas.order import OrderCreate, OrderUpdate


def _load_order(db: Session, order_id: int) -> Optional[Order]:
    return (
        db.query(Order)
        .options(
            joinedload(Order.customer),
            joinedload(Order.items).joinedload(OrderItem.product).joinedload(Product.category),
        )
        .filter(Order.id == order_id)
        .first()
    )


def get_order(db: Session, order_id: int) -> Optional[Order]:
    return _load_order(db, order_id)


def get_orders(
    db: Session,
    skip: int = 0,
    limit: int = 50,
    status: Optional[OrderStatus] = None,
    customer_id: Optional[int] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
) -> List[Order]:
    query = db.query(Order).options(
        joinedload(Order.customer),
        joinedload(Order.items).joinedload(OrderItem.product),
    )
    if status:
        query = query.filter(Order.status == status)
    if customer_id:
        query = query.filter(Order.customer_id == customer_id)
    if date_from:
        query = query.filter(func.date(Order.created_at) >= date_from)
    if date_to:
        query = query.filter(func.date(Order.created_at) <= date_to)
    return query.order_by(Order.created_at.desc()).offset(skip).limit(limit).all()


def count_orders(db: Session, status: Optional[OrderStatus] = None, for_date: Optional[date] = None) -> int:
    query = db.query(Order)
    if status:
        query = query.filter(Order.status == status)
    if for_date:
        query = query.filter(func.date(Order.created_at) == for_date)
    return query.count()


def create_order(db: Session, order_in: OrderCreate) -> Order:
    total = Decimal("0")
    items = []
    for item_in in order_in.items:
        subtotal = Decimal(str(item_in.unit_price)) * item_in.quantity
        total += subtotal
        items.append(
            OrderItem(
                product_id=item_in.product_id,
                quantity=item_in.quantity,
                unit_price=item_in.unit_price,
                subtotal=subtotal,
            )
        )
    order = Order(
        customer_id=order_in.customer_id,
        order_type=order_in.order_type,
        notes=order_in.notes,
        total_amount=total,
        items=items,
    )
    db.add(order)
    db.commit()
    db.refresh(order)
    return _load_order(db, order.id)


def update_order_status(db: Session, order: Order, status: OrderStatus) -> Order:
    order.status = status
    db.commit()
    db.refresh(order)
    return _load_order(db, order.id)


def get_revenue(db: Session, for_date: Optional[date] = None) -> Decimal:
    query = db.query(func.sum(Order.total_amount)).filter(
        Order.status.notin_([OrderStatus.cancelled])
    )
    if for_date:
        query = query.filter(func.date(Order.created_at) == for_date)
    result = query.scalar()
    return result or Decimal("0")
