#!/bin/bash
set -e

echo "Waiting for PostgreSQL..."
while ! pg_isready -h db -p 5432 -U docuser; do
  sleep 1
done

echo "PostgreSQL is ready!"

# Run any migrations or setup here if needed
exec "$@"
