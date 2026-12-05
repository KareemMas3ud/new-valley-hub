import os
import sys
from pathlib import Path
import django

# Setup Django environment
BASE_DIR = Path(__file__).resolve().parent
sys.path.append(str(BASE_DIR))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'new_valley_hub.settings')
django.setup()

from django.core.management import call_command
from tourism.models import Attraction, GovernorProfile, MuseumArtifact, SouvenirAsset, TeamMember
from services.models import Service, ServiceCategory
from hospitality.models import Hotel
from marketplace.models import Product

FIXTURE_PATH = BASE_DIR / 'tourism' / 'fixtures' / 'demo_catalog.json'


def seed_comprehensive_data():
    """Idempotently seed the complete verified New Valley Hub demo catalog.

    Safe to run on every container boot (Hugging Face Spaces, Railway, Render):
    - If the catalog is already populated, exits cleanly without disturbing user data.
    - On a fresh database, loads the verified demo_catalog.json fixture containing
      all 27 attractions, 8 hotels, 6 EGP products, 22 services, 2 3D museum models,
      6 souvenir backgrounds, 3 Team SandScript makers, and the current Governor.
    """
    already_seeded = (
        Attraction.objects.exists()
        and Hotel.objects.exists()
        and Product.objects.exists()
        and Service.objects.exists()
        and MuseumArtifact.objects.exists()
        and TeamMember.objects.exists()
        and GovernorProfile.objects.exists()
        and SouvenirAsset.objects.exists()
    )

    if already_seeded:
        print(
            f"[seed] Database already seeded ({Attraction.objects.count()} attractions, "
            f"{Hotel.objects.count()} hotels, {Product.objects.count()} products, "
            f"{Service.objects.count()} services, {MuseumArtifact.objects.count()} museum artifacts, "
            f"{TeamMember.objects.count()} makers) — skipping."
        )
        return

    if not FIXTURE_PATH.exists():
        raise FileNotFoundError(f"Catalog fixture not found at {FIXTURE_PATH}")

    print(f"[seed] Loading complete verified New Valley Hub catalog from {FIXTURE_PATH.name}...")
    call_command('loaddata', str(FIXTURE_PATH), verbosity=1)

    print(
        f"[seed] Complete: {Attraction.objects.count()} attractions, "
        f"{ServiceCategory.objects.count()} service categories, "
        f"{Service.objects.count()} services, "
        f"{Hotel.objects.count()} hotels, "
        f"{Product.objects.count()} products, "
        f"{MuseumArtifact.objects.count()} museum artifacts, "
        f"{SouvenirAsset.objects.count()} souvenir assets, "
        f"{TeamMember.objects.count()} team members, "
        f"{GovernorProfile.objects.count()} governor profile."
    )


if __name__ == '__main__':
    seed_comprehensive_data()
