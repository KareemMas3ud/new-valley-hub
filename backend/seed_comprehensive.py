import argparse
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
from django.db import transaction
from tourism.models import Attraction, GovernorProfile, MuseumArtifact, SouvenirAsset, TeamMember
from services.models import Service, ServiceCategory
from hospitality.models import Hotel
from marketplace.models import Product

FIXTURE_PATH = BASE_DIR / 'tourism' / 'fixtures' / 'demo_catalog.json'
MIN_EXPECTED_ATTRACTIONS = 50


def seed_comprehensive_data(force: bool = False):
    """Idempotently seed the complete verified New Valley Hub demo catalog.

    Safe to run on every container boot (Hugging Face Spaces, Railway, Render):
    - If the full expanded catalog (>=50 attractions + all companion tables) is
      already populated and --force is not passed, exits cleanly without
      disturbing any data.
    - If --force is passed, OR if an older partial catalog (<50 attractions) is
      detected, refreshes ONLY catalog tables inside an atomic transaction while
      preserving auth_user, UserSavedTrip, UserSavedSouvenir, and site settings.
    """
    attraction_count = Attraction.objects.count()
    already_seeded = (
        attraction_count >= MIN_EXPECTED_ATTRACTIONS
        and Hotel.objects.exists()
        and Product.objects.exists()
        and Service.objects.exists()
        and MuseumArtifact.objects.exists()
        and TeamMember.objects.exists()
        and GovernorProfile.objects.exists()
        and SouvenirAsset.objects.exists()
    )

    if already_seeded and not force:
        print(
            f"[seed] Database already seeded ({attraction_count} attractions, "
            f"{Hotel.objects.count()} hotels, {Product.objects.count()} products, "
            f"{Service.objects.count()} services, {MuseumArtifact.objects.count()} museum artifacts, "
            f"{TeamMember.objects.count()} makers) — skipping."
        )
        return

    if not FIXTURE_PATH.exists():
        raise FileNotFoundError(f"Catalog fixture not found at {FIXTURE_PATH}")

    needs_refresh = force or (0 < attraction_count < MIN_EXPECTED_ATTRACTIONS)
    if needs_refresh:
        reason = "--force requested" if force else f"outdated catalog ({attraction_count} < {MIN_EXPECTED_ATTRACTIONS} attractions)"
        print(f"[seed] Refreshing catalog tables ({reason}); preserving auth_user, UserSavedTrip, UserSavedSouvenir...")

    with transaction.atomic():
        if needs_refresh:
            # Clear catalog tables in FK-safe order without touching user tables
            MuseumArtifact.objects.all().delete()
            SouvenirAsset.objects.all().delete()
            TeamMember.objects.all().delete()
            GovernorProfile.objects.all().delete()
            Service.objects.all().delete()
            ServiceCategory.objects.all().delete()
            Hotel.objects.all().delete()
            Product.objects.all().delete()
            Attraction.objects.all().delete()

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


def main():
    parser = argparse.ArgumentParser(description='Seed the New Valley Hub demo catalog.')
    parser.add_argument(
        '--force',
        action='store_true',
        help='Force refresh of catalog tables while preserving auth_user, UserSavedTrip, and UserSavedSouvenir.',
    )
    args = parser.parse_args()
    seed_comprehensive_data(force=args.force)


if __name__ == '__main__':
    main()
