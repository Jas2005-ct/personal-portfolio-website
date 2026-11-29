#!/usr/bin/env bash
# exit on error
set -o errexit

# Install uv as a standalone binary (kept outside the Python environment so
# dependency syncing cannot remove it). Pinned to the version that produced uv.lock.
curl -LsSf https://astral.sh/uv/0.11.7/install.sh | sh
export PATH="$HOME/.local/bin:$PATH"

# Install dependencies into the active Python environment. Render's start
# command runs `gunicorn ...` directly, so packages must be available on the
# default PATH rather than in a project-local .venv.
export UV_PROJECT_ENVIRONMENT="$(python -c 'import sys; print(sys.prefix)')"
# --inexact keeps any platform-provided packages that are not in the lockfile.
uv sync --frozen --inexact

# Build Tailwind CSS (package.json lives in theme/static_src)
cd theme/static_src && npm ci && npm run build && cd ../..

python manage.py collectstatic --no-input
python manage.py migrate
python manage.py createsuperuser_if_none_exists
