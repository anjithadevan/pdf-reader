@echo off
REM Create .env file from example if it doesn't exist
if not exist .env (
    copy .env.example .env
    echo Created .env file from .env.example
)

REM Start all services
echo Starting services...
docker-compose up -d

REM Wait for services to be ready
echo Waiting for services to start...
timeout /t 10 /nobreak

REM Run database migrations
echo Running database migrations...
docker-compose exec -T api alembic upgrade head

REM Check if services are running
echo Service status:
docker-compose ps

echo.
echo Services are running!
echo API: http://localhost:8000
echo API Docs: http://localhost:8000/docs
echo Frontend: http://localhost:3000
