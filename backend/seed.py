"""
Seed script — populates the database with demo data.
Run: python seed.py (with DATABASE_URL env var or from inside Docker)
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

from app.core.database import SessionLocal, engine
from app.core.database import Base
from app.core.security import get_password_hash
from app.models import *  # noqa


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # --- Admin user ---
        from app.models.user import User, UserRole
        if not db.query(User).filter(User.email == "admin@gustopos.com").first():
            db.add(User(name="Admin Chef", email="admin@gustopos.com",
                        password_hash=get_password_hash("Admin1234!"),
                        role=UserRole.admin, is_active=True))
            db.add(User(name="Kitchen Staff", email="staff@gustopos.com",
                        password_hash=get_password_hash("Staff1234!"),
                        role=UserRole.staff, is_active=True))
            print("✓ Users created")

        # --- Categories ---
        from app.models.category import Category
        cats = [
            Category(name="Pizzas", description="Wood-fired artisan pizzas", sort_order=1, active=True),
            Category(name="Burgers", description="Gourmet beef & chicken burgers", sort_order=2, active=True),
            Category(name="Pasta", description="Fresh handmade pasta dishes", sort_order=3, active=True),
            Category(name="Salads", description="Fresh seasonal salads", sort_order=4, active=True),
            Category(name="Drinks", description="Beverages & cocktails", sort_order=5, active=True),
            Category(name="Desserts", description="Sweet endings", sort_order=6, active=True),
        ]
        if not db.query(Category).first():
            db.add_all(cats)
            db.flush()
            print("✓ Categories created")

        # --- Products ---
        from app.models.product import Product
        from decimal import Decimal
        if not db.query(Product).first():
            pizza_id = db.query(Category).filter(Category.name == "Pizzas").first().id
            burger_id = db.query(Category).filter(Category.name == "Burgers").first().id
            pasta_id = db.query(Category).filter(Category.name == "Pasta").first().id
            salad_id = db.query(Category).filter(Category.name == "Salads").first().id
            drinks_id = db.query(Category).filter(Category.name == "Drinks").first().id
            dessert_id = db.query(Category).filter(Category.name == "Desserts").first().id

            products = [
                Product(category_id=pizza_id, name="Signature Gusto Pizza", description="Spicy salami, honey drizzle, mozzarella, and fresh basil", price=Decimal("18.50"), available=True),
                Product(category_id=pizza_id, name="Margherita Classica", description="San Marzano tomato, fresh mozzarella, basil", price=Decimal("14.00"), available=True),
                Product(category_id=burger_id, name="Double Wagyu Smash", description="Double wagyu beef patties, house sauce, aged cheddar", price=Decimal("22.00"), available=True),
                Product(category_id=burger_id, name="Crispy Chicken Burger", description="Buttermilk fried chicken, slaw, sriracha mayo", price=Decimal("16.50"), available=True),
                Product(category_id=pasta_id, name="Shrimp Scampi Pasta", description="Garlic butter, white wine sauce, and fresh herbs", price=Decimal("19.75"), available=True),
                Product(category_id=pasta_id, name="Truffle Carbonara", description="Guanciale, egg yolk, pecorino, black truffle shavings", price=Decimal("23.00"), available=True),
                Product(category_id=salad_id, name="Harvest Green Bowl", description="Seasonal greens, citrus vinaigrette, toasted nuts", price=Decimal("14.50"), available=True),
                Product(category_id=drinks_id, name="Negroni Gusto", description="Classic gin, vermouth, and campari", price=Decimal("15.00"), available=True),
                Product(category_id=drinks_id, name="Fresh Orange Juice", description="Freshly squeezed, served with ice", price=Decimal("6.00"), available=True),
                Product(category_id=dessert_id, name="Blueberry Stack", description="Buttermilk pancakes with wild blueberries and grade A maple syrup", price=Decimal("12.00"), available=True),
                Product(category_id=dessert_id, name="Tiramisu", description="Classic Italian tiramisu with espresso and mascarpone", price=Decimal("10.00"), available=True),
            ]
            db.add_all(products)
            db.flush()
            print("✓ Products created")

        # --- Demo customer ---
        from app.models.customer import Customer
        if not db.query(Customer).first():
            customers = [
                Customer(full_name="John Smith", phone_number="+1 555 0101"),
                Customer(full_name="Alice Wong", phone_number="+1 555 0102"),
                Customer(full_name="Marcus Brown", phone_number="+1 555 0103"),
                Customer(full_name="Sarah Davis", phone_number="+1 555 0104"),
            ]
            db.add_all(customers)
            db.flush()
            print("✓ Customers created")

        db.commit()
        print("\n✅ Seed data inserted successfully!")
        print("\nAdmin credentials:")
        print("  Email: admin@gustopos.com")
        print("  Password: Admin1234!")

    except Exception as e:
        db.rollback()
        print(f"❌ Seed failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
