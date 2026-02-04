.PHONY: help build up down restart logs test clean

help:
	@echo "Document Knowledge Service - Available Commands"
	@echo "================================================"
	@echo "make build      - Build Docker images"
	@echo "make up         - Start all services"
	@echo "make down       - Stop all services"
	@echo "make restart    - Restart all services"
	@echo "make logs       - View logs (all services)"
	@echo "make logs-api   - View API logs"
	@echo "make logs-worker - View worker logs"
	@echo "make test       - Run tests"
	@echo "make clean      - Clean up containers and volumes"
	@echo "make shell      - Open shell in API container"

build:
	docker-compose build

up:
	@if [ ! -f .env ]; then cp .env.example .env; fi
	docker-compose up -d
	@echo "Services starting... Wait 10 seconds"
	@sleep 10
	@echo "✅ Services are up!"
	@echo "API: http://localhost:8000"
	@echo "Docs: http://localhost:8000/docs"

down:
	docker-compose down

restart:
	docker-compose restart

logs:
	docker-compose logs -f

logs-api:
	docker-compose logs -f api

logs-worker:
	docker-compose logs -f worker

test:
	docker-compose exec api pytest tests/ -v

clean:
	docker-compose down -v
	rm -rf __pycache__
	rm -rf app/__pycache__
	rm -rf .pytest_cache
	find . -type d -name "__pycache__" -exec rm -rf {} +

shell:
	docker-compose exec api /bin/bash

db-shell:
	docker-compose exec db psql -U docuser -d docknowledge
