# syntax=docker/dockerfile:1

# Stage 1: Build Inertia + React + Tailwind v4 production assets
FROM node:22-bookworm-slim AS frontend
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY resources ./resources
COPY public ./public
COPY tsconfig.json vite.config.ts ./
RUN npm run build && rm -f public/hot

# Stage 2: Build the Laravel for Go control plane binary
FROM golang:1-bookworm AS backend
WORKDIR /app
ENV GOTOOLCHAIN=auto
ENV CGO_ENABLED=0

COPY go.mod go.sum ./
RUN go mod download

COPY . .
COPY --from=frontend /app/public/build ./public/build
RUN go build -trimpath -ldflags="-s -w" -o /out/flagforge-control-plane .

# Stage 3: Minimal non-root runtime image
FROM debian:bookworm-slim AS runtime
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates tzdata \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 10001 --create-home appuser

WORKDIR /app

COPY --from=backend /out/flagforge-control-plane ./flagforge-control-plane
COPY --from=frontend /app/public ./public
COPY resources/views ./resources/views
COPY docker-entrypoint.sh ./docker-entrypoint.sh

RUN chmod +x ./flagforge-control-plane ./docker-entrypoint.sh \
    && mkdir -p storage/app storage/logs \
    && chown -R appuser:appuser /app

USER appuser

ENV APP_ENV=production
ENV APP_DEBUG=false
ENV PORT=8000
EXPOSE 8000

ENTRYPOINT ["./docker-entrypoint.sh"]
