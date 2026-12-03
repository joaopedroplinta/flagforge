.PHONY: up down migrate seed dev-go dev-rust test bench build-release

up:
	docker compose up -d --wait

down:
	docker compose down

migrate:
	cd control-plane && laravel migrate

seed:
	cd control-plane && laravel db:seed

dev-go:
	cd control-plane && npm run dev

dev-rust:
	cd eval-engine && npm run dev

test:
	cd control-plane && go vet ./... && go test ./... && npm run types:check && npm run build
	cd eval-engine && cargo clippy --all-targets -- -D warnings && cargo test

build-release:
	cd control-plane && npm run build && go build -o bin/flagforge-control-plane .
	cd eval-engine && cargo build --release

bench:
	@test -n "$(API_KEY)" || (echo "Usage: make bench API_KEY=ff_prod_..." && exit 1)
	API_KEY=$(API_KEY) node benchmarks/run.mjs
