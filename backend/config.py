"""Variáveis de ambiente da aplicação, carregadas uma única vez."""
import os

from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
JWT_SECRET = os.getenv("JWT_SECRET")
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL")
RESEND_API_KEY = os.getenv("RESEND_API_KEY", "")
FRONTEND_URLS = [url.strip() for url in os.getenv("FRONTEND_URL", "").split(",") if url.strip()]
