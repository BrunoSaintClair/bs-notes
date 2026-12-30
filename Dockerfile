# Gera duas imagens do mesmo build do React (veja o "target" no docker-compose.yml):
# - front: Nginx com os arquivos estáticos;
# - back: API em FastAPI, que também monta o HTML das páginas e por isso leva o index.html.

# ==========================================
# Build do frontend (Vite + React)
# ==========================================
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend

COPY frontend/package*.json ./
# A auditoria do npm não altera o que é instalado e pode travar o build por minutos
RUN npm ci --no-audit --no-fund

ARG VITE_GOOGLE_CLIENT_ID
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID

ARG VITE_API_URL=""
ENV VITE_API_URL=$VITE_API_URL

COPY frontend/ ./
RUN npm run build

# ==========================================
# Front: Nginx
# ==========================================
FROM nginx:alpine AS front

COPY --from=frontend-builder /app/frontend/dist /usr/share/nginx/html
# As páginas vêm do backend, com título e prévia próprios. Sem este arquivo aqui,
# o Nginx não tem como entregar a versão genérica por engano.
RUN rm /usr/share/nginx/html/index.html

COPY frontend/nginx.conf.template /etc/nginx/templates/default.conf.template

# Faz a imagem do Nginx preencher NGINX_LOCAL_RESOLVERS com o DNS do Docker
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1

EXPOSE 80

# ==========================================
# Back: FastAPI
# ==========================================
FROM python:3.12-slim AS back

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

COPY backend/requirements-prod.txt ./
RUN pip install --no-cache-dir -r requirements-prod.txt

COPY backend/ ./
COPY --from=frontend-builder /app/frontend/dist/index.html /app/static/index.html

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
