"""
Django settings for new_valley_hub project.
"""

from datetime import timedelta
from pathlib import Path
import os

from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv
import dj_database_url

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

# Load environment variables from backend/.env (safe no-op if absent)
load_dotenv(BASE_DIR / '.env')

# Debug flag (defaults safely to False)
DEBUG = os.environ.get('DEBUG', 'False').strip().lower() in ('true', '1', 'yes')

# Secret key — required in production; dev-only fallback permitted when DEBUG=True
SECRET_KEY = os.environ.get('SECRET_KEY')
if not SECRET_KEY:
    if DEBUG:
        SECRET_KEY = 'django-insecure-local-dev-only-change-in-production'
    else:
        raise ImproperlyConfigured('SECRET_KEY environment variable is required when DEBUG=False.')

# Allowed hosts (comma-separated via ALLOWED_HOSTS env var)
_default_hosts = 'localhost,127.0.0.1,.hf.space,api.newvalley.kareemmas3ud.me,new-valley-hub-production.up.railway.app,kareemmas3ud.pythonanywhere.com'
ALLOWED_HOSTS = [
    h.strip().replace('https://', '').replace('http://', '').rstrip('/')
    for h in os.environ.get('ALLOWED_HOSTS', _default_hosts).split(',')
    if h.strip()
]
if os.environ.get('SPACE_ID') and '.hf.space' not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append('.hf.space')

# Trust Railway / reverse-proxy HTTPS headers so media & API URLs build as https://
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
USE_X_FORWARDED_HOST = True

# Application definition
INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'corsheaders',
    'core',
    'tourism',
    'services',
    'hospitality',
    'marketplace',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'new_valley_hub.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'new_valley_hub.wsgi.application'

# Database — PostgreSQL in production (DATABASE_URL), SQLite locally
if os.environ.get('DATABASE_URL'):
    DATABASES = {
        'default': dj_database_url.config(
            default=os.environ.get('DATABASE_URL'),
            conn_max_age=600,
            conn_health_checks=True,
        )
    }
else:
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': BASE_DIR / 'db.sqlite3',
        }
    }

# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# Internationalization
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

# Static & Media files (Django 5 STORAGES API)
STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

STORAGES = {
    'default': {
        'BACKEND': 'django.core.files.storage.FileSystemStorage',
    },
    'staticfiles': {
        'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage',
    },
}

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# CORS settings (comma-separated via CORS_ALLOWED_ORIGINS env var + optional FRONTEND_URL)
_default_cors = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
    'https://newvalley.kareemmas3ud.me',
    'https://new-valley-hub.vercel.app',
]
_env_cors = [
    o.strip().rstrip('/')
    for o in os.environ.get('CORS_ALLOWED_ORIGINS', '').split(',')
    if o.strip()
]
_frontend_url = os.environ.get('FRONTEND_URL', '').strip().rstrip('/')
if _frontend_url and _frontend_url not in _env_cors:
    _env_cors.append(_frontend_url)

CORS_ALLOW_ALL_ORIGINS = False
if _env_cors:
    CORS_ALLOWED_ORIGINS = list(dict.fromkeys(_env_cors + (['http://localhost:5173', 'http://127.0.0.1:5173'] if DEBUG else [])))
else:
    CORS_ALLOWED_ORIGINS = _default_cors

CORS_ALLOWED_ORIGIN_REGEXES = [
    r'^http://192\.168\.\d+\.\d+:\d+$',
    r'^http://10\.\d+\.\d+\.\d+:\d+$',
    r'^https://.*\.vercel\.app$',
]
CORS_ALLOW_CREDENTIALS = True
CORS_ALLOW_HEADERS = [
    'accept',
    'accept-encoding',
    'authorization',
    'content-type',
    'dnt',
    'origin',
    'user-agent',
    'x-csrftoken',
    'x-requested-with',
]

# CSRF trusted origins (comma-separated via CSRF_TRUSTED_ORIGINS env var)
_default_csrf = [
    'https://*.hf.space',
    'https://newvalley.kareemmas3ud.me',
    'https://api.newvalley.kareemmas3ud.me',
    'https://new-valley-hub-production.up.railway.app',
    'https://kareemmas3ud.pythonanywhere.com',
    'https://new-valley-hub.vercel.app',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
]
_env_csrf = [
    o.strip().rstrip('/')
    for o in os.environ.get('CSRF_TRUSTED_ORIGINS', '').split(',')
    if o.strip()
]
if _env_csrf:
    CSRF_TRUSTED_ORIGINS = list(dict.fromkeys(_env_csrf + (['http://localhost:5173', 'http://127.0.0.1:5173'] if DEBUG else [])))
else:
    CSRF_TRUSTED_ORIGINS = _default_csrf
if os.environ.get('SPACE_ID') and 'https://*.hf.space' not in CSRF_TRUSTED_ORIGINS:
    CSRF_TRUSTED_ORIGINS.append('https://*.hf.space')

# Django REST Framework
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.AllowAny',
    ],
}

# SimpleJWT
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(days=1),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=30),
    'ROTATE_REFRESH_TOKENS': True,
}
