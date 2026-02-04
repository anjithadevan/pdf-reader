@echo off
REM Create .env file from example if it doesn't exist
if not exist .env (
    copy .env.example .env
)

REM Start all services
docker-compose up -d

REM Wait for services to be ready
echo Waiting for services to start...
timeout /t 10 /nobreak

REM Check if services are running
docker-compose ps
