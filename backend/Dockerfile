# Production Dockerfile for Hugging Face Spaces (Docker SDK, port 7860, UID 1000)
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PORT=7860

# Create non-root user with UID 1000 (required by Hugging Face Spaces)
RUN useradd -m -u 1000 user

WORKDIR /app

# Install Python dependencies first for better layer caching
COPY --chown=user:user requirements.txt /app/requirements.txt
RUN pip install --upgrade pip && pip install -r /app/requirements.txt

# Copy backend source code and tracked media assets
COPY --chown=user:user . /app

# Ensure runtime-writable directories exist and are owned by UID 1000
RUN mkdir -p /app/staticfiles /app/media && chown -R user:user /app

# Switch to non-root user (UID 1000)
USER user

# Collect static assets at build time using a build-only placeholder SECRET_KEY
RUN SECRET_KEY=build-time-collectstatic-placeholder DEBUG=False python manage.py collectstatic --noinput

EXPOSE 7860

# Run migrations, seed verified demo catalog (idempotently), and start Gunicorn on port 7860
CMD ["sh", "-c", "python manage.py migrate --noinput && python seed_comprehensive.py && gunicorn new_valley_hub.wsgi --bind 0.0.0.0:7860 --timeout 120"]
