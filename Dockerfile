# Use an official Python runtime as a parent image
FROM python:3.12-slim

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PORT=8000

# Set work directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    curl \
    && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Install uv (pinned to the version used to generate uv.lock)
COPY --from=ghcr.io/astral-sh/uv:0.11.7 /uv /uvx /bin/

# uv creates /app/.venv by default; put its binaries on PATH so plain
# `python` and `gunicorn` commands below use the locked environment.
ENV PATH="/app/.venv/bin:$PATH"

# Copy the dependency manifests first so this layer is cached between builds
COPY pyproject.toml uv.lock ./

# Install dependencies from the lockfile (project source is copied later)
RUN uv sync --frozen --no-install-project

# Copy the rest of the application code
COPY . /app/

# Build Tailwind CSS, collect static files
# NOTE: build-only settings are passed inline (ARG-free) so they never persist
# into the runtime image. DEBUG=true lets collectstatic run without a real
# SECRET_KEY; runtime settings come exclusively from the deployment platform.
RUN cd theme/static_src && npm ci && npm run build && cd ../..
RUN DEBUG=true python manage.py collectstatic --no-input

# Expose the port
EXPOSE 8000

# Apply migrations (fail hard on error), then start Gunicorn via exec (signal-friendly)
CMD ["sh", "-c", "python manage.py migrate --no-input && exec gunicorn project.wsgi:application --bind 0.0.0.0:${PORT}"]
