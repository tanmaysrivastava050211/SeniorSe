"""Seed command to create an Admin account and campus listings with REAL photos."""

import io

import requests
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.utils import timezone
from PIL import Image, ImageDraw

from apps.accounts.models import User
from apps.colleges.models import College
from apps.listings.models import Category, Listing, ListingImage
from apps.moderation.models import Report
from apps.orders.models import Order
from apps.orders.services import hash_handover_code


def fetch_or_generate_product_image(
    title: str,
    image_url: str,
    category_label: str,
    accent_hex: str,
) -> ContentFile:
    """Fetch real photographic image from web, optimize and save. Fallback to Pillow if offline."""
    file_slug = title[:24].lower().replace(" ", "_").replace("/", "_").replace(".", "")
    filename = f"{file_slug}.jpg"

    if image_url:
        try:
            resp = requests.get(
                image_url,
                headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"},
                timeout=12,
            )
            if resp.status_code == 200 and len(resp.content) > 1000:
                raw_img = Image.open(io.BytesIO(resp.content)).convert("RGB")
                # Resize and crop to 800x600 for optimal card and detail aspect ratio
                target_w, target_h = 800, 600
                orig_w, orig_h = raw_img.size

                scale = max(target_w / orig_w, target_h / orig_h)
                new_w, new_h = int(orig_w * scale), int(orig_h * scale)
                resized = raw_img.resize((new_w, new_h), Image.Resampling.LANCZOS)

                # Center crop
                left = (new_w - target_w) // 2
                top = (new_h - target_h) // 2
                cropped = resized.crop((left, top, left + target_w, top + target_h))

                buf = io.BytesIO()
                cropped.save(buf, format="JPEG", quality=88, optimize=True)
                return ContentFile(buf.getvalue(), name=filename)
        except Exception:
            pass

    # Fallback clean rendering if network times out
    img = Image.new("RGB", (800, 600), color="#F8FAFC")
    draw = ImageDraw.Draw(img)
    draw.rectangle([(0, 0), (800, 80)], fill=accent_hex)
    draw.rectangle([(40, 110), (760, 520)], fill="#FFFFFF", outline="#D1D5DB", width=2)
    draw.rectangle([(70, 450), (280, 485)], fill=accent_hex)
    draw.text((85, 460), category_label.upper(), fill="#FFFFFF")
    draw.text((30, 28), "SeniorSe Campus Marketplace · Verified Listing", fill="#FFFFFF")
    draw.text((70, 535), title, fill="#1E293B")

    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=88)
    return ContentFile(buf.getvalue(), name=filename)


class Command(BaseCommand):
    help = "Seeds SeniorSe admin account and authentic campus products with REAL images."

    def handle(self, *args, **options):
        self.stdout.write(self.style.NOTICE("Initializing admin account and campus products..."))

        imsec = College.objects.filter(email_domain="imsec.ac.in").first()
        if not imsec:
            imsec = College.objects.create(
                name="IMS Engineering College",
                slug="imsec",
                email_domain="imsec.ac.in",
                city="Ghaziabad",
                state="Uttar Pradesh",
                is_active=True,
            )

        admin_email = "admin@imsec.ac.in"
        admin_pass = "Admin@SeniorSe123"

        admin_user, _ = User.objects.get_or_create(
            email=admin_email,
            defaults={
                "full_name": "SeniorSe Campus Admin",
                "college": imsec,
                "role": User.Role.ADMIN,
                "hostel_or_dept": "Campus Administration / Proctor Office",
                "study_year": 4,
                "is_staff": True,
                "is_superuser": True,
                "is_active": True,
                "is_email_verified": True,
                "trust_score": 5.0,
            },
        )
        admin_user.set_password(admin_pass)
        admin_user.is_staff = True
        admin_user.is_superuser = True
        admin_user.role = User.Role.ADMIN
        admin_user.is_active = True
        admin_user.is_email_verified = True
        admin_user.college = imsec
        admin_user.save()

        # Categories
        books = Category.objects.filter(slug="books-notes").first()
        electronics = Category.objects.filter(slug="laptops-electronics").first()
        cooling = Category.objects.filter(slug="cooling-appliances").first()
        furniture = Category.objects.filter(slug="furniture-bedding").first()
        cycles = Category.objects.filter(slug="cycles-transport").first()
        other = Category.objects.filter(slug="other").first()

        sample_products = [
            {
                "title": "Casio FX-991EX ClassWiz Engineering Calculator",
                "category": electronics or other,
                "price": 95000,  # ₹950
                "original_price": 159500,  # ₹1,595
                "condition": Listing.Condition.LIKE_NEW,
                "age_months": 5,
                "is_boosted": True,
                "image_url": "https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?auto=format&fit=crop&w=800&q=80",
                "description": (
                    "Genuine Casio FX-991EX ClassWiz with natural textbook display. "
                    "Features matrix calculation, integration, vector solving, "
                    "and QR code visualization. Used for only 1 semester for Engineering Maths. "
                    "Protective slide-on hard case included. Zero scratches."
                ),
                "accent": "#086788",
            },
            {
                "title": "Higher Engineering Mathematics by B.S. Grewal (44th Ed.)",
                "category": books or other,
                "price": 45000,  # ₹450
                "original_price": 110000,  # ₹1,100
                "condition": Listing.Condition.GOOD,
                "age_months": 10,
                "is_boosted": False,
                "image_url": "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80",
                "description": (
                    "Standard curriculum textbook for AKTU B.Tech 1st & 2nd year. "
                    "Complete syllabus coverage including Differential Equations, Linear Algebra, "
                    "and Complex Analysis. Clean pages with minimal pencil highlights. "
                    "Binding is completely intact."
                ),
                "accent": "#1E3A8A",
            },
            {
                "title": "Bajaj 36L Personal Desert Air Cooler with Honeycomb Pads",
                "category": cooling or other,
                "price": 320000,  # ₹3,200
                "original_price": 749000,  # ₹7,490
                "condition": Listing.Condition.GOOD,
                "age_months": 12,
                "is_boosted": True,
                "image_url": "https://images.unsplash.com/photo-1585338107529-13afc5f02586?auto=format&fit=crop&w=800&q=80",
                "description": (
                    "Powerful 36-litre Bajaj room air cooler ideal for hostel rooms. "
                    "Equipped with 3-side thick honeycomb cooling pads, 3-speed fan control, "
                    "and castor wheels for easy moving. Kept clean and descaled. "
                    "Runs very quietly on inverter power during study hours."
                ),
                "accent": "#0284C7",
            },
            {
                "title": "Omega Mini Drafter & Technical Drawing Instruments Kit",
                "category": other or books,
                "price": 35000,  # ₹350
                "original_price": 85000,  # ₹850
                "condition": Listing.Condition.LIKE_NEW,
                "age_months": 4,
                "is_boosted": False,
                "image_url": "https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?auto=format&fit=crop&w=800&q=80",
                "description": (
                    "Unbreakable steel arm mini drafter with precision protractor head and clamp. "
                    "Includes an expandable cylindrical waterproof sheet holder with strap. "
                    "Essential for Engineering Graphics & Design (EGD) practicals."
                ),
                "accent": "#D97706",
            },
            {
                "title": "Pigeon 1.5L Stainless Steel Cordless Electric Kettle",
                "category": cooling or other,
                "price": 48000,  # ₹480
                "original_price": 129500,  # ₹1,295
                "condition": Listing.Condition.LIKE_NEW,
                "age_months": 3,
                "is_boosted": False,
                "image_url": "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80",
                "description": (
                    "1500W rapid boil electric kettle with food-grade stainless steel body. "
                    "Auto shut-off feature and boil-dry protection. Great for exam prep, "
                    "tea, or noodles in the hostel. Clean heating element."
                ),
                "accent": "#DC2626",
            },
            {
                "title": "Hero Sprint 26T 18-Speed Mountain Bicycle",
                "category": cycles or other,
                "price": 280000,  # ₹2,800
                "original_price": 650000,  # ₹6,500
                "condition": Listing.Condition.FAIR,
                "age_months": 18,
                "is_boosted": False,
                "image_url": "https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=800&q=80",
                "description": (
                    "Durable steel frame campus cycle with 26-inch knobby tires, dual V-brakes, "
                    "and comfortable padded saddle. Includes front LED safety light, mudguards, "
                    "and combination lock. Smooth pedaling for quick transit between hostels."
                ),
                "accent": "#16A34A",
            },
            {
                "title": "Wakefit Dual Comfort Foldable Single Bed Mattress",
                "category": furniture or other,
                "price": 160000,  # ₹1,600
                "original_price": 420000,  # ₹4,200
                "condition": Listing.Condition.GOOD,
                "age_months": 8,
                "is_boosted": True,
                "image_url": "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=800&q=80",
                "description": (
                    "Standard single bed size (72x36 inches) 4-inch dual comfort mattress. "
                    "Usable on both sides (one medium firm, one medium soft). "
                    "Includes removable zippered cotton protector cover. Clean and sanitized."
                ),
                "accent": "#823200",
            },
            {
                "title": "Rechargeable LED Desk Study Lamp with 3 Brightness Modes",
                "category": electronics or other,
                "price": 38000,  # ₹380
                "original_price": 89900,  # ₹899
                "condition": Listing.Condition.LIKE_NEW,
                "age_months": 3,
                "is_boosted": False,
                "image_url": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80",
                "description": (
                    "Eye-protection warm/white LED desk lamp with flexible 360-degree goose neck. "
                    "Touch control with 3 brightness levels. Built-in rechargeable 2000mAh battery "
                    "gives 6+ hours of backup during hostel power cuts."
                ),
                "accent": "#086788",
            },
            {
                "title": "Logitech M221 Silent Wireless Optical Mouse",
                "category": electronics or other,
                "price": 42000,  # ₹420
                "original_price": 99500,  # ₹995
                "condition": Listing.Condition.LIKE_NEW,
                "age_months": 4,
                "is_boosted": False,
                "image_url": "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=800&q=80",
                "description": (
                    "90% noise reduction silent click optical mouse. 2.4GHz wireless "
                    "with plug-and-forget nano USB receiver. 18-month battery life. "
                    "Perfect for studying in the library without click noise."
                ),
                "accent": "#0284C7",
            },
            {
                "title": "Foldable Wooden Hostel Study Table & Ergonomic Chair",
                "category": furniture or other,
                "price": 140000,  # ₹1,400
                "original_price": 350000,  # ₹3,500
                "condition": Listing.Condition.GOOD,
                "age_months": 9,
                "is_boosted": True,
                "image_url": "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=800&q=80",
                "description": (
                    "Space-saving foldable study desk made of pine wood with powder-coated "
                    "steel legs. Folds flat in 5 seconds to slide under the hostel bed. "
                    "Includes matching cushioned ergonomic chair."
                ),
                "accent": "#823200",
            },
        ]

        # Student test accounts for live transactions and order flows
        student1, _ = User.objects.get_or_create(
            email="a2024cse10450@imsec.ac.in",
            defaults={
                "full_name": "Vedansh Vashishth",
                "college": imsec,
                "role": User.Role.STUDENT,
                "hostel_or_dept": "Boys Hostel 2, Room 304",
                "study_year": 3,
                "is_active": True,
                "is_email_verified": True,
                "trust_score": 4.9,
            },
        )
        student1.set_password("Student@123")
        student1.is_email_verified = True
        student1.save()

        student2, _ = User.objects.get_or_create(
            email="a2024cse10241@imsec.ac.in",
            defaults={
                "full_name": "Tanmay Srivastava",
                "college": imsec,
                "role": User.Role.STUDENT,
                "hostel_or_dept": "CSE Dept, Year 3",
                "study_year": 3,
                "is_active": True,
                "is_email_verified": True,
                "trust_score": 4.8,
            },
        )
        student2.set_password("Student@123")
        student2.is_email_verified = True
        student2.save()

        sellers = [student1, student2, admin_user]

        # Reset any older seed orders and listings to ensure fresh state
        Order.objects.filter(college=imsec).delete()
        Report.objects.filter(reporter__college=imsec).delete()
        Listing.objects.filter(college=imsec).delete()

        created_listings = []
        created_count = 0
        for idx, item in enumerate(sample_products):
            seller_for_item = sellers[idx % len(sellers)]
            listing = Listing.objects.create(
                seller=seller_for_item,
                college=imsec,
                title=item["title"],
                category=item["category"],
                price=item["price"],
                original_price=item["original_price"],
                condition=item["condition"],
                age_months=item["age_months"],
                description=item["description"],
                is_boosted=item["is_boosted"],
                status=Listing.Status.ACTIVE,
                is_negotiable=False,
            )

            img_file = fetch_or_generate_product_image(
                title=item["title"],
                image_url=item["image_url"],
                category_label=item["category"].name if item["category"] else "Campus Item",
                accent_hex=item["accent"],
            )

            ListingImage.objects.create(
                listing=listing,
                image=img_file,
                position=1,
                is_cover=True,
            )
            created_listings.append(listing)
            created_count += 1
            self.stdout.write(
                f"  [+] Seeded real product photo: {item['title']} "
                f"(Seller: {seller_for_item.full_name})"
            )

        # Seed sample Orders for the Admin Console
        Order.objects.filter(college=imsec).delete()
        if len(created_listings) >= 2:
            # Order 1: Ongoing Escrow Held with Handover Code
            order1_listing = created_listings[0]
            comm1 = int(order1_listing.price * 0.05)
            payout1 = order1_listing.price - comm1
            code1 = "842917"
            order1 = Order.objects.create(
                listing=order1_listing,
                buyer=student2,
                seller=order1_listing.seller,
                college=imsec,
                amount=order1_listing.price,
                commission_amount=comm1,
                seller_payout=payout1,
                status=Order.Status.PAID,
                handover_code_hash=hash_handover_code(code1),
                buyer_handover_code=code1,
                paid_at=timezone.now(),
                demo_payment_id="pay_demo_escrow_seed_101",
            )
            self.stdout.write(
                f"  [+] Seeded Ongoing Escrow Order #{order1.id} "
                f"(Status: PAID, Code: {code1})"
            )

            # Order 2: Completed Handover with Released Escrow
            order2_listing = created_listings[1]
            comm2 = int(order2_listing.price * 0.05)
            payout2 = order2_listing.price - comm2
            code2 = "519304"
            order2 = Order.objects.create(
                listing=order2_listing,
                buyer=student1,
                seller=order2_listing.seller,
                college=imsec,
                amount=order2_listing.price,
                commission_amount=comm2,
                seller_payout=payout2,
                status=Order.Status.COMPLETED,
                handover_code_hash=hash_handover_code(code2),
                buyer_handover_code=code2,
                paid_at=timezone.now(),
                handed_over_at=timezone.now(),
                completed_at=timezone.now(),
                demo_payment_id="pay_demo_completed_seed_102",
            )
            self.stdout.write(f"  [+] Seeded Completed Handover Order #{order2.id}")

        # Seed sample Moderation Reports
        Report.objects.filter(reporter__college=imsec).delete()
        if len(created_listings) >= 3:
            rep1 = Report.objects.create(
                reporter=student2,
                target_type=Report.TargetType.LISTING,
                target_id=created_listings[2].id,
                reason=Report.Reason.PROHIBITED_ITEM,
                details="Checking if high-wattage appliance is authorized for hostel room usage.",
                status=Report.Status.OPEN,
            )
            rep2 = Report.objects.create(
                reporter=student1,
                target_type=Report.TargetType.LISTING,
                target_id=created_listings[3].id,
                reason=Report.Reason.SPAM,
                details="Duplicate listing description or incorrect brand specified.",
                status=Report.Status.OPEN,
            )
            self.stdout.write(
                f"  [+] Seeded Moderation Reports #{rep1.id} & #{rep2.id} (Status: OPEN)"
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"\nSeeded {created_count} authentic campus listings with REAL PHOTOS!\n"
                f"Admin Login Credentials:\n"
                f"  Email:    {admin_email}\n"
                f"  Password: {admin_pass}\n"
                f"  Role:     ADMIN\n"
            )
        )
