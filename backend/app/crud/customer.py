from typing import Optional
from sqlalchemy.orm import Session
from app.models.customer import Customer
from app.schemas.customer import CustomerCreate, CustomerUpdate


def get_customer(db: Session, customer_id: int) -> Optional[Customer]:
    return db.query(Customer).filter(Customer.id == customer_id).first()


def get_customer_by_telegram(db: Session, telegram_id: int) -> Optional[Customer]:
    return db.query(Customer).filter(Customer.telegram_id == telegram_id).first()


def get_customers(db: Session, skip: int = 0, limit: int = 100):
    return db.query(Customer).offset(skip).limit(limit).all()


def create_customer(db: Session, customer_in: CustomerCreate) -> Customer:
    customer = Customer(**customer_in.model_dump())
    db.add(customer)
    db.commit()
    db.refresh(customer)
    return customer


def update_customer(db: Session, customer: Customer, customer_in: CustomerUpdate) -> Customer:
    for field, value in customer_in.model_dump(exclude_unset=True).items():
        setattr(customer, field, value)
    db.commit()
    db.refresh(customer)
    return customer


def get_or_create_customer(db: Session, telegram_id: int, full_name: str) -> Customer:
    customer = get_customer_by_telegram(db, telegram_id)
    if not customer:
        customer = create_customer(db, CustomerCreate(telegram_id=telegram_id, full_name=full_name))
    return customer
