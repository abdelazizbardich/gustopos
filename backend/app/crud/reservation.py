from datetime import date
from typing import List, Optional
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from app.models.reservation import Reservation, ReservationStatus
from app.schemas.reservation import ReservationCreate, ReservationUpdate


def get_reservation(db: Session, reservation_id: int) -> Optional[Reservation]:
    return (
        db.query(Reservation)
        .options(joinedload(Reservation.customer))
        .filter(Reservation.id == reservation_id)
        .first()
    )


def get_reservations(
    db: Session,
    skip: int = 0,
    limit: int = 50,
    status: Optional[ReservationStatus] = None,
    for_date: Optional[date] = None,
    customer_id: Optional[int] = None,
) -> List[Reservation]:
    query = db.query(Reservation).options(joinedload(Reservation.customer))
    if status:
        query = query.filter(Reservation.status == status)
    if for_date:
        query = query.filter(Reservation.reservation_date == for_date)
    if customer_id:
        query = query.filter(Reservation.customer_id == customer_id)
    return query.order_by(Reservation.reservation_date, Reservation.reservation_time).offset(skip).limit(limit).all()


def count_reservations(db: Session, for_date: Optional[date] = None) -> int:
    query = db.query(Reservation)
    if for_date:
        query = query.filter(Reservation.reservation_date == for_date)
    return query.count()


def create_reservation(db: Session, reservation_in: ReservationCreate) -> Reservation:
    reservation = Reservation(**reservation_in.model_dump())
    db.add(reservation)
    db.commit()
    db.refresh(reservation)
    return get_reservation(db, reservation.id)


def update_reservation(db: Session, reservation: Reservation, reservation_in: ReservationUpdate) -> Reservation:
    for field, value in reservation_in.model_dump(exclude_unset=True).items():
        setattr(reservation, field, value)
    db.commit()
    db.refresh(reservation)
    return get_reservation(db, reservation.id)
