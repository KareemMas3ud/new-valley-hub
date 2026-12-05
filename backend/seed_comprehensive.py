import os
import shutil
import sys
from pathlib import Path
import django

# Setup Django environment
BASE_DIR = Path(__file__).resolve().parent
sys.path.append(str(BASE_DIR))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'new_valley_hub.settings')
django.setup()

from tourism.models import Attraction, GovernorProfile, SouvenirAsset
from services.models import Service, ServiceCategory
from hospitality.models import Hotel
from marketplace.models import Product


def seed_comprehensive_data():
    print("Seeding comprehensive data for New Valley Hub...")

    # Clear existing catalog data (preserves auth_user, saved trips, souvenirs, team, museum 3D)
    Attraction.objects.all().delete()
    Service.objects.all().delete()
    ServiceCategory.objects.all().delete()
    Hotel.objects.all().delete()
    Product.objects.all().delete()
    SouvenirAsset.objects.all().delete()

    # Ensure GovernorProfile singleton exists with current defaults
    GovernorProfile.load()

    # ========== ATTRACTIONS ==========
    attractions_data = [
        {
            "name": "White Desert National Park",
            "desc": "A surreal landscape of chalk rock formations shaped by wind and sand. Perfect for camping under the stars and experiencing the otherworldly beauty of Egypt's desert.",
            "type": "natural",
            "lat": 27.3292,
            "lon": 28.1362,
            "duration": 180,
            "price": 100.00,
            "img": "/media/locations/white_desert.jpg",
            "addr": "Farafra Oasis, New Valley Governorate",
        },
        {
            "name": "Temple of Hibis",
            "desc": "The largest and best-preserved temple of the Persian period in Egypt. Built during the 6th century BC, it showcases stunning hieroglyphics and ancient architecture.",
            "type": "historical",
            "lat": 25.4764,
            "lon": 30.5562,
            "duration": 90,
            "price": 80.00,
            "img": "/media/locations/hibis_temple.jpg",
            "addr": "Kharga Oasis, New Valley Governorate",
        },
        {
            "name": "Al-Qasr Islamic Village",
            "desc": "A living medieval village with narrow alleys, mud-brick houses, and historic mosques. Experience traditional Egyptian desert life frozen in time.",
            "type": "cultural",
            "lat": 25.6983,
            "lon": 28.8872,
            "duration": 120,
            "price": 40.00,
            "img": "/media/locations/dakhla_village.jpg",
            "addr": "Dakhla Oasis, New Valley Governorate",
        },
        {
            "name": "Farafra Oasis",
            "desc": "The smallest and most isolated oasis in the Western Desert. Known for its hot springs, palm groves, and as the gateway to the White Desert.",
            "type": "natural",
            "lat": 27.0602,
            "lon": 27.9715,
            "duration": 90,
            "price": 0.00,
            "img": "/media/locations/farafra_oasis.jpg",
            "addr": "Farafra Oasis, New Valley Governorate",
        },
        {
            "name": "Crystal Mountain",
            "desc": "A spectacular rock formation covered in quartz crystals that sparkle under the desert sun. Located between Bahariya and Farafra oases.",
            "type": "natural",
            "lat": 27.2660,
            "lon": 28.2320,
            "duration": 60,
            "price": 0.00,
            "img": "/media/locations/crystal_mountain.jpg",
            "addr": "White Desert Road, Farafra",
        },
        {
            "name": "Dakhla Oasis",
            "desc": "Famous for its medieval mud-brick villages, hot springs, and ancient tombs. A perfect blend of history and nature.",
            "type": "cultural",
            "lat": 25.5000,
            "lon": 29.0000,
            "duration": 240,
            "price": 0.00,
            "img": "/media/locations/dakhla_village.jpg",
            "addr": "Dakhla Oasis, New Valley Governorate",
        },
        {
            "name": "Necropolis of Al-Bagawat",
            "desc": "One of the oldest Christian cemeteries in the world, dating back to the 3rd-7th centuries AD. Features beautifully decorated mud-brick chapels.",
            "type": "historical",
            "lat": 25.4857,
            "lon": 30.5550,
            "duration": 75,
            "price": 60.00,
            "img": "/media/locations/necropolis.jpg",
            "addr": "Kharga Oasis, New Valley Governorate",
        },
        {
            "name": "Kharga Oasis",
            "desc": "The capital and most developed of the Western Desert oases. Home to ancient fortresses, Roman temples, and modern amenities.",
            "type": "cultural",
            "lat": 25.4390,
            "lon": 30.5586,
            "duration": 180,
            "price": 0.00,
            "img": "/media/locations/hibis.jpg",
            "addr": "Kharga City, New Valley Governorate",
        },
        {
            "name": "Black Desert",
            "desc": "A unique landscape covered in black volcanic rocks contrasting sharply with golden sand. Perfect for off-road adventures.",
            "type": "natural",
            "lat": 28.0250,
            "lon": 28.7000,
            "duration": 120,
            "price": 0.00,
            "img": "/media/locations/black_desert.jpg",
            "addr": "Northern Farafra, New Valley Governorate",
        },
        {
            "name": "Qasr Al-Ghuwayta",
            "desc": "Ancient fortress temple south of Kharga dating back to the 27th Dynasty and expanded in the Ptolemaic era.",
            "type": "historical",
            "lat": 25.3235,
            "lon": 30.5528,
            "duration": 60,
            "price": 50.00,
            "img": "/media/locations/qasr_ghuwayta.jpg",
            "addr": "South Kharga, New Valley Governorate",
        },
        {
            "name": "Al-Nadora Fortress",
            "desc": "Historic Roman sandstone fortress and hilltop watchtower overlooking Kharga Oasis and ancient desert caravan routes.",
            "type": "historical",
            "lat": 25.4742,
            "lon": 30.5625,
            "duration": 60,
            "price": 40.00,
            "img": "/media/locations/nadora_fortress.jpg",
            "addr": "Kharga Oasis, New Valley Governorate",
        },
        {
            "name": "Temple of Dush",
            "desc": "Roman sandstone temple and mud-brick fortress at ancient Kysis in Baris Oasis, dedicated to Serapis and Isis along the Darb el-Dush caravan route.",
            "type": "historical",
            "lat": 24.5762,
            "lon": 30.7031,
            "duration": 90,
            "price": 50.00,
            "img": "/media/locations/temple_of_dush.jpg",
            "addr": "Baris Oasis, New Valley Governorate",
        },
        {
            "name": "Deir El-Hagar",
            "desc": "A restored Roman sandstone temple in Dakhla dedicated to the Theban Triad with vivid reliefs and sweeping desert views.",
            "type": "historical",
            "lat": 25.6644,
            "lon": 28.8147,
            "duration": 60,
            "price": 50.00,
            "img": "/media/locations/hibis_temple.jpg",
            "addr": "Dakhla Oasis, New Valley Governorate",
        },
        {
            "name": "New Valley Museum",
            "desc": "Regional archaeological museum in Kharga housing pharaonic, Roman, Coptic, and Islamic treasures discovered across the oases.",
            "type": "cultural",
            "lat": 25.4385,
            "lon": 30.5540,
            "duration": 90,
            "price": 50.00,
            "img": "/media/locations/new_valley_museum.jpg",
            "addr": "Kharga City, New Valley Governorate",
        },
        {
            "name": "Date Palm Farms",
            "desc": "Experience traditional oasis agriculture and taste the world-famous New Valley Siwi and Medjool dates fresh from the grove.",
            "type": "cultural",
            "lat": 25.7000,
            "lon": 28.9000,
            "duration": 60,
            "price": 20.00,
            "img": "/media/locations/date_farm.jpg",
            "addr": "Dakhla Oasis, New Valley Governorate",
        },
        {
            "name": "Bir Sahara Desert Spring",
            "desc": "A natural geothermal hot spring in the middle of the desert providing a restorative bathing experience surrounded by dunes.",
            "type": "natural",
            "lat": 27.2000,
            "lon": 27.8000,
            "duration": 90,
            "price": 30.00,
            "img": "/media/locations/hot_spring.jpg",
            "addr": "Farafra Oasis, New Valley Governorate",
        },
    ]

    for item in attractions_data:
        Attraction.objects.create(
            name=item["name"],
            description=item["desc"],
            attraction_type=item["type"],
            visit_duration_minutes=item["duration"],
            opening_time="08:00",
            closing_time="18:00",
            ticket_price=item["price"],
            latitude=item["lat"],
            longitude=item["lon"],
            address=item["addr"],
            image=item["img"],
        )

    # ========== HIERARCHICAL SERVICE CATEGORIES & SERVICES ==========
    p_dining = ServiceCategory.objects.create(name="Dining & Restaurants", slug="dining-restaurants", order=1)
    p_medical = ServiceCategory.objects.create(name="Medical Infrastructure", slug="medical", order=2)
    p_emergency = ServiceCategory.objects.create(name="Emergency Services", slug="emergency", order=3)
    p_general = ServiceCategory.objects.create(name="General Services", slug="general-services", order=4)

    cats = {
        "restaurant": ServiceCategory.objects.create(name="Restaurant", slug="restaurant", parent=p_dining, order=1),
        "hospital": ServiceCategory.objects.create(name="Hospital", slug="hospital", parent=p_medical, order=1),
        "police": ServiceCategory.objects.create(name="Police", slug="police", parent=p_emergency, order=1),
        "bank": ServiceCategory.objects.create(name="Bank", slug="bank", parent=p_general, order=1),
        "transport": ServiceCategory.objects.create(name="Transportation", slug="transport", parent=p_general, order=2),
        "fuel": ServiceCategory.objects.create(name="Gas Station", slug="fuel", parent=p_general, order=3),
    }

    services_data = [
        {"name": "Kharga General Hospital", "cat": "hospital", "lat": 25.4400, "lon": 30.5500, "phone": "+20 92 292 0011", "emergency": True, "is_24": True},
        {"name": "Dakhla Hospital", "cat": "hospital", "lat": 25.5000, "lon": 29.0000, "phone": "+20 92 282 1234", "emergency": True, "is_24": True},
        {"name": "Tourism Police Kharga", "cat": "police", "lat": 25.4350, "lon": 30.5480, "phone": "126", "emergency": True, "is_24": True},
        {"name": "Dakhla Police Station", "cat": "police", "lat": 25.4950, "lon": 28.9950, "phone": "122", "emergency": True, "is_24": True},
        {"name": "National Bank of Egypt - Kharga", "cat": "bank", "lat": 25.4420, "lon": 30.5550, "phone": "+20 92 292 3456", "emergency": False, "is_24": False},
        {"name": "Banque Misr - Dakhla", "cat": "bank", "lat": 25.4970, "lon": 28.9720, "phone": "+20 92 282 5678", "emergency": False, "is_24": False},
        {"name": "Oasis Bedouin Restaurant", "cat": "restaurant", "lat": 25.4380, "lon": 30.5600, "phone": "+20 100 123 4567", "emergency": False, "is_24": False},
        {"name": "Desert Rose Café", "cat": "restaurant", "lat": 25.4950, "lon": 28.9730, "phone": "+20 100 234 5678", "emergency": False, "is_24": False},
        {"name": "Kharga Bus Station", "cat": "transport", "lat": 25.4450, "lon": 30.5450, "phone": "+20 92 292 7890", "emergency": False, "is_24": True},
        {"name": "Farafra Gas Station", "cat": "fuel", "lat": 27.0600, "lon": 27.9700, "phone": "+20 100 345 6789", "emergency": False, "is_24": True},
    ]

    for item in services_data:
        Service.objects.create(
            name=item["name"],
            description=f"Essential local service in New Valley ({item['cat']}).",
            category=cats[item["cat"]],
            is_emergency=item["emergency"],
            is_24_hours=item["is_24"],
            latitude=item["lat"],
            longitude=item["lon"],
            address="New Valley Governorate, Egypt",
            phone_number=item["phone"],
        )

    # ========== HOTELS ==========
    hotels_data = [
        {"name": "Sol Y Mar Pioneers Hotel", "stars": 4, "price": "$$", "lat": 25.4500, "lon": 30.5400, "img": "/media/hotels/luxury_hotel.jpg", "phone": "+20 92 292 7982"},
        {"name": "Qasr El-Bagawat Hotel", "stars": 3, "price": "$", "lat": 25.4800, "lon": 30.5300, "img": "/media/hotels/budget_hotel.jpg", "phone": "+20 92 292 6140"},
        {"name": "Badawiya Hotel Farafra", "stars": 3, "price": "$$", "lat": 27.0600, "lon": 27.9700, "img": "/media/hotels/boutique_hotel.jpg", "phone": "+20 92 251 0060"},
        {"name": "Desert Lodge Dakhla", "stars": 4, "price": "$$$", "lat": 25.4950, "lon": 28.9700, "img": "/media/hotels/boutique_hotel.jpg", "phone": "+20 92 282 1500"},
        {"name": "Al Tarfa Desert Sanctuary", "stars": 5, "price": "$$$", "lat": 25.5000, "lon": 28.9500, "img": "/media/hotels/luxury_hotel.jpg", "phone": "+20 92 282 8800"},
    ]

    for item in hotels_data:
        Hotel.objects.create(
            name=item["name"],
            description=f"{item['stars']}-star eco-accommodation with authentic oasis hospitality.",
            stars=item["stars"],
            price_range=item["price"],
            booking_url=f"https://www.booking.com/searchresults.html?ss={item['name'].replace(' ', '+')}+Egypt",
            latitude=item["lat"],
            longitude=item["lon"],
            address="New Valley Governorate, Egypt",
            phone_number=item["phone"],
            image=item["img"],
        )

    # ========== MARKETPLACE PRODUCTS (EGP) ==========
    products_data = [
        {"name": "Organic Medjool Dates (1kg)", "desc": "Premium sun-ripened dates from Kharga oasis farms", "price": 240.00, "seller": "Kharga Farm Co-op", "contact": "+20 100 111 2222"},
        {"name": "Handwoven Palm Basket", "desc": "Traditional palm-frond basket crafted by Dakhla artisans", "price": 320.00, "seller": "Dakhla Crafts", "contact": "+20 100 222 3333"},
        {"name": "Desert Honey (500g)", "desc": "Pure raw wildflower honey harvested from oasis blooms", "price": 380.00, "seller": "Oasis Apiary", "contact": "+20 100 333 4444"},
        {"name": "Siwi Pottery Set", "desc": "Hand-painted clay plates and bowls fired in traditional kilns", "price": 550.00, "seller": "Mut Pottery", "contact": "+20 100 444 5555"},
        {"name": "Embroidered Bedouin Scarf", "desc": "Hand-embroidered heritage desert scarf with authentic motifs", "price": 450.00, "seller": "Desert Textiles", "contact": "+20 100 555 6666"},
    ]

    for item in products_data:
        Product.objects.create(
            name=item["name"],
            description=item["desc"],
            price=item["price"],
            seller_name=item["seller"],
            seller_contact=item["contact"],
            image="/media/products/dates.jpg",
        )

    # ========== SOUVENIR BACKGROUNDS ==========
    souvenir_dir = BASE_DIR / "media" / "souvenir" / "assets"
    souvenir_dir.mkdir(parents=True, exist_ok=True)
    for order, (title, fname) in enumerate([
        ("White Desert Chalk Formations", "white_desert.jpg"),
        ("Temple of Hibis", "hibis_temple.jpg"),
        ("Farafra Oasis Palms", "farafra_oasis.jpg"),
        ("Crystal Mountain", "crystal_mountain.jpg"),
    ], start=1):
        src = BASE_DIR / "media" / "locations" / fname
        if src.exists():
            shutil.copy2(src, souvenir_dir / fname)
            SouvenirAsset.objects.create(
                name=title,
                category="background",
                image_file=f"souvenir/assets/{fname}",
                display_order=order,
            )

    print(
        f"Seeding complete: {Attraction.objects.count()} attractions, {Service.objects.count()} services, "
        f"{Hotel.objects.count()} hotels, {Product.objects.count()} products, {SouvenirAsset.objects.count()} souvenir assets."
    )


if __name__ == "__main__":
    seed_comprehensive_data()
