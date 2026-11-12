import sys
import os

# Add parent directory to path so script can be run standalone
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from app.core.database import SessionLocal, Base, engine
from app.core.security import hash_password, generate_agent_api_key
from app.models.college import College, Shop
from app.models.user import User, UserRole
from app.models.pricing import Pricing
from app.models.printer import Printer, PrinterStatus
from app.models.agent import Agent, AgentStatus


def seed_database():
    """Initializes tables and populates default demo data for campus printing."""
    print("[*] Creating database schema tables...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # 1. College
        college = db.query(College).filter(College.code == "IIE-CAMPUS").first()
        if not college:
            print("[+] Seeding demo college: Indian Institute of Engineering (IIE-CAMPUS)")
            college = College(
                name="Indian Institute of Engineering",
                code="IIE-CAMPUS",
                address="Academic Complex, North Campus, Sector 4",
                domain="iie.edu",
                is_active=True
            )
            db.add(college)
            db.flush()
        else:
            print("[i] College already exists.")

        # 2. Shop
        shop = db.query(Shop).filter(Shop.college_id == college.id, Shop.name == "Central Library Print Station").first()
        if not shop:
            print("[+] Seeding print shop: Central Library Print Station")
            shop = Shop(
                college_id=college.id,
                name="Central Library Print Station",
                location="Ground Floor, Room 102, Central Library",
                contact_phone="+919876543210",
                is_active=True,
                auto_print_enabled=True
            )
            db.add(shop)
            db.flush()
        else:
            print("[i] Print shop already exists.")

        # 3. Default Pricing for Shop
        pricing = db.query(Pricing).filter(Pricing.shop_id == shop.id, Pricing.paper_size == "A4").first()
        if not pricing:
            print("[+] Seeding pricing configuration (A4 paper size)")
            pricing = Pricing(
                shop_id=shop.id,
                paper_size="A4",
                bw_single_rate=2.00,
                bw_duplex_rate=1.50,
                color_single_rate=10.00,
                color_duplex_rate=8.00,
                is_active=True
            )
            db.add(pricing)

        # 4. Printer
        printer = db.query(Printer).filter(Printer.shop_id == shop.id).first()
        if not printer:
            print("[+] Seeding physical printer: Central Laser Master (HP LaserJet Pro)")
            printer = Printer(
                shop_id=shop.id,
                name="Central Laser Master",
                system_name="Microsoft Print to PDF",  # Compatible out-of-the-box on Windows
                connection_type="usb",
                status=PrinterStatus.ONLINE,
                capabilities={"color": True, "duplex": True, "paper_sizes": ["A4", "A3"]},
                is_default=True,
                is_active=True
            )
            db.add(printer)

        # 5. Agent
        agent = db.query(Agent).filter(Agent.shop_id == shop.id).first()
        agent_raw_key = None
        if not agent:
            raw_key, hashed_key = generate_agent_api_key()
            agent_raw_key = raw_key
            print(f"[+] Seeding Desktop Agent record. Agent API Key: {raw_key}")
            agent = Agent(
                shop_id=shop.id,
                name="Front Desk Desktop Agent #1",
                api_key_hash=hashed_key,
                status=AgentStatus.DISCONNECTED,
                os_type="windows",
                version="1.0.0"
            )
            db.add(agent)

        # 6. Admin User
        admin_user = db.query(User).filter(User.email == "admin@campusprint.edu").first()
        if not admin_user:
            print("[+] Seeding Admin user: admin@campusprint.edu / AdminPassword123!")
            admin_user = User(
                email="admin@campusprint.edu",
                phone="+919999900001",
                full_name="Campus Admin",
                hashed_password=hash_password("AdminPassword123!"),
                role=UserRole.ADMIN,
                college_id=college.id,
                is_active=True
            )
            db.add(admin_user)

        # 7. Operator User
        operator_user = db.query(User).filter(User.email == "operator@campusprint.edu").first()
        if not operator_user:
            print("[+] Seeding Shop Operator: operator@campusprint.edu / OperatorPassword123!")
            operator_user = User(
                email="operator@campusprint.edu",
                phone="+919999900002",
                full_name="Rajesh (Library Operator)",
                hashed_password=hash_password("OperatorPassword123!"),
                role=UserRole.OPERATOR,
                college_id=college.id,
                shop_id=shop.id,
                is_active=True
            )
            db.add(operator_user)

        # 8. Student User
        student_user = db.query(User).filter(User.email == "student@iie.edu").first()
        if not student_user:
            print("[+] Seeding Student user: student@iie.edu / StudentPassword123!")
            student_user = User(
                email="student@iie.edu",
                phone="+919999900003",
                full_name="Aarav Sharma",
                hashed_password=hash_password("StudentPassword123!"),
                role=UserRole.STUDENT,
                college_id=college.id,
                is_active=True
            )
            db.add(student_user)

        db.commit()
        print("[SUCCESS] Database seeding completed successfully!")
        if agent_raw_key:
            print(f"\n[IMPORTANT] Store this Agent Key in printer-agent/.env: AGENT_KEY={agent_raw_key}\n")

    except Exception as e:
        db.rollback()
        print(f"[!] Error seeding database: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
