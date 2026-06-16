import os
import httpx
from typing import Optional

API_BASE = os.getenv("API_BASE_URL", "http://backend:8000/api/v1")


async def _get(path: str, params: dict = None) -> Optional[dict]:
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.get(f"{API_BASE}{path}", params=params)
        r.raise_for_status()
        return r.json()


async def _post(path: str, data: dict) -> Optional[dict]:
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.post(f"{API_BASE}{path}", json=data)
        r.raise_for_status()
        return r.json()


async def get_categories():
    return await _get("/categories", {"active_only": True})


async def get_products(category_id: int):
    return await _get("/products", {"category_id": category_id, "available_only": True})


async def get_or_create_customer(telegram_id: int, full_name: str, phone: Optional[str] = None):
    """Try to find customer by telegram_id; create if not found."""
    try:
        customers = await _get("/customers", {"skip": 0, "limit": 1000})
        for c in customers:
            if c.get("telegram_id") == telegram_id:
                return c
    except Exception:
        pass
    return await _post("/customers", {
        "telegram_id": telegram_id,
        "full_name": full_name,
        "phone_number": phone,
    })


async def place_order(customer_id: int, order_type: str, notes: str, items: list):
    return await _post("/orders", {
        "customer_id": customer_id,
        "order_type": order_type,
        "notes": notes,
        "items": items,
    })


async def get_customer_orders(customer_id: int):
    return await _get("/orders", {"customer_id": customer_id, "limit": 5})


async def place_reservation(customer_id: int, res_date: str, res_time: str, guests: int, notes: str):
    return await _post("/reservations", {
        "customer_id": customer_id,
        "reservation_date": res_date,
        "reservation_time": res_time,
        "guest_count": guests,
        "notes": notes,
    })
