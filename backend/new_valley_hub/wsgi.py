"""
WSGI config for new_valley_hub project.
"""

from pathlib import Path
import os

from dotenv import load_dotenv
from django.core.wsgi import get_wsgi_application

load_dotenv(Path(__file__).resolve().parent.parent / '.env')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'new_valley_hub.settings')

application = get_wsgi_application()
