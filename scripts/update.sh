#!/usr/bin/env bash
# ChoreManager update script.
# Run from the repo root: bash scripts/update.sh

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

# ── helpers ───────────────────────────────────────────────────────────────────

ok()   { echo "  ✓ $*"; }
info() { echo "  → $*"; }
banner() {
  local text="$1"
  local line
  line=$(printf '─%.0s' $(seq 1 $((${#text} + 4))))
  echo ""
  echo "┌${line}┐"
  echo "│  ${text}  │"
  echo "└${line}┘"
}

# ── step 1: pull latest ───────────────────────────────────────────────────────

banner "Pulling latest changes"
if git rev-parse --git-dir > /dev/null 2>&1; then
  BEFORE=$(git rev-parse HEAD)
  git pull
  AFTER=$(git rev-parse HEAD)
  if [ "$BEFORE" = "$AFTER" ]; then
    ok "Already up to date"
  else
    ok "Updated to $(git rev-parse --short HEAD)"
    echo ""
    git log --oneline "${BEFORE}..${AFTER}"
  fi
else
  info "Not a git repo — skipping git pull"
fi

# ── step 2: install dependencies ─────────────────────────────────────────────

banner "Installing dependencies"
npm install
ok "Dependencies up to date"

# ── step 3: run migrations ────────────────────────────────────────────────────

banner "Running database migrations"
if [ ! -f backend/.env ]; then
  echo ""
  echo "  ✖  backend/.env not found."
  echo "     Run the setup script first: node scripts/setup.js"
  exit 1
fi
(cd backend && npx prisma migrate deploy)
ok "Database schema up to date"

# ── done ─────────────────────────────────────────────────────────────────────

banner "Update complete!"
echo ""
echo "  Restart the servers to pick up any changes:"
echo ""
echo "    # Terminal 1 — backend"
echo "    cd backend && npm run dev"
echo ""
echo "    # Terminal 2 — frontend"
echo "    cd frontend && npm run dev"
echo ""
