# syntax=docker/dockerfile:1

# Stage 1: Build the Laravel for Rust evaluation engine release binary
FROM rust:1-bookworm AS builder
WORKDIR /app

COPY Cargo.toml Cargo.lock build.rs ./
COPY src ./src
COPY database ./database
COPY public ./public

RUN cargo build --release --locked

# Stage 2: Minimal non-root runtime image
FROM debian:bookworm-slim AS runtime
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates libssl3 tzdata \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 10001 --create-home appuser

WORKDIR /app

COPY --from=builder /app/target/release/eval-engine ./eval-engine
COPY docker-entrypoint.sh ./docker-entrypoint.sh

RUN chmod +x ./eval-engine ./docker-entrypoint.sh \
    && mkdir -p storage/app storage/logs \
    && chown -R appuser:appuser /app

USER appuser

ENV APP_ENV=production
ENV APP_DEBUG=false
ENV SERVER_PORT=8001
EXPOSE 8001

ENTRYPOINT ["./docker-entrypoint.sh"]
