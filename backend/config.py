"""Variáveis de ambiente da aplicação, carregadas uma única vez."""
import os

from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
JWT_SECRET = os.getenv("JWT_SECRET")
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL")
RESEND_API_KEY = os.getenv("RESEND_API_KEY", "")
SENTRY_DSN = os.getenv("SENTRY_DSN", "").strip()
FRONTEND_URLS = [url.strip() for url in os.getenv("FRONTEND_URL", "").split(",") if url.strip()]

# Endereço oficial do blog (o primeiro domínio), usado em RSS, sitemap e compartilhamento
SITE_URL = (FRONTEND_URLS[0] if FRONTEND_URLS else "http://localhost:5173").rstrip("/")
