#!/usr/bin/env bash
# F-20 local release rehearsal (supports TEST-412 to TEST-415; it does NOT replace the deployed checks).
# Rehearses what the Cloud Run migration job and the smoke test do, on a local database that is first put in the state
# production is in (all migrations released on `main`, existing rows, an administrator whose password was changed):
#   1. apply the migrations that exist on main, store existing rows and a changed administrator
#   2. run the migration job command (prisma migrate deploy && seed) with NODE_ENV=production
#   3. check that existing rows and the changed administrator are untouched and only missing demo accounts were created
#   4. run the migration job command a second time: nothing changes (idempotent)
#   5. start the built server (NODE_ENV=production, APP_COMMIT=<commit>) and run deploy/smoke_test.py against it
# Usage: REHEARSAL_DB_URL=postgresql://user:pass@host:5432/emptydb scripts/f20-release-rehearsal.sh
# The database must be empty and is left in place. Seed passwords are generated per run and never printed.
set -euo pipefail
: "${REHEARSAL_DB_URL:?Set REHEARSAL_DB_URL to an empty database}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/server"
URL="$REHEARSAL_DB_URL"
PURL="${URL%%\?*}" # psql does not accept the Prisma ?schema= parameter
COMMIT="$(git rev-parse HEAD)"
PORT_R="${REHEARSAL_PORT:-3901}"
TMP="$(mktemp -d)"
SERVER_PID=""
cleanup() { [ -n "$SERVER_PID" ] && kill "$SERVER_PID" 2>/dev/null || true; rm -rf "$TMP"; }
trap cleanup EXIT
q() { psql "$PURL" -Atq -v ON_ERROR_STOP=1 -c "$1"; }

# Source check first, before any database connection: the build in step 5 must match APP_COMMIT, so server/ and client/
# may have no tracked change and no untracked file (git-ignored files such as node_modules, dist and .env are not source).
SRC_DIRTY="$(git -C "$ROOT" status --porcelain --untracked-files=all -- server client)"
if [ -n "$SRC_DIRTY" ]; then echo "REFUSED: server/ or client/ has uncommitted or untracked files, so the build would not match APP_COMMIT"; echo "$SRC_DIRTY"; exit 2; fi
echo "Source check: server/ and client/ match commit $COMMIT (no tracked change, no untracked file)"

# Safety: refuse anything but an empty, disposable, local database. Nothing is written before these checks pass.
DB_HOST="$(printf '%s' "$PURL" | sed -E 's#^[a-z]+://([^@/]*@)?([^:/?]*).*#\2#')"
DB_NAME="$(printf '%s' "$PURL" | sed -E 's#^[a-z]+://[^/]*/([^?]*).*#\1#')"
case "$DB_HOST" in localhost|127.0.0.1|::1|"[::1]") ;; *) echo "REFUSED: database host '$DB_HOST' is not local"; exit 2;; esac
case "$DB_NAME" in *rehearsal*) ;; *) echo "REFUSED: database name '$DB_NAME' must contain 'rehearsal' to mark it as disposable"; exit 2;; esac
echo "Target database: $(q "SELECT 'name='||current_database()||' server='||coalesce(host(inet_server_addr()),'socket')||':'||coalesce(inet_server_port()::text,'-')||' user='||current_user")"
TABLES="$(q "SELECT count(*) FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog','information_schema')")"
if [ "$TABLES" != 0 ]; then echo "REFUSED: the database is not empty ($TABLES tables)"; exit 2; fi
echo "Target checks: local host, disposable name, 0 tables"

# Migrations already released on main (the production database state before this release), all read from one pinned commit.
MAIN_REF="${MAIN_REF:-origin/main}"
MAIN_SHA="$(git -C "$ROOT" rev-parse --verify "$MAIN_REF^{commit}")"
git -C "$ROOT" archive "$MAIN_SHA" server/prisma/schema.prisma server/prisma/migrations | tar -x -C "$TMP"
mkdir -p "$TMP/prisma" && mv "$TMP/server/prisma/schema.prisma" "$TMP/server/prisma/migrations" "$TMP/prisma/"
echo "Commit under test: $COMMIT"
echo "Production state rehearsed: schema and migrations from $MAIN_REF = $MAIN_SHA: $(ls "$TMP/prisma/migrations" | grep -c "^2") migrations"
echo "Migrations in this release: $(ls prisma/migrations | grep -c "^2")"
echo
echo "1. Apply the migrations released on main and store existing rows"
DATABASE_URL="$URL" npx prisma migrate deploy --schema "$TMP/prisma/schema.prisma" 2>&1 | grep -E "applied|No pending|Error"
psql "$PURL" -q -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO "Department" ("code","name","isActive","createdAt","updatedAt") VALUES ('IT','Renamed IT by an administrator',true,now(),now()),('OPS','Operations',true,now(),now());
-- The administrator exists already and changed their password and name; a demo requester was deactivated by the administrator.
INSERT INTO "User" ("email","name","passwordHash","role","isActive","departmentId","createdAt")
  SELECT 'admin@purchaseflow.test','Admin (changed)','existing-admin-hash','ADMIN',true,d."id",now() FROM "Department" d WHERE d."code"='IT';
INSERT INTO "User" ("email","name","passwordHash","role","isActive","departmentId","createdAt")
  SELECT 'ploy@purchaseflow.test','Ploy','existing-ploy-hash','REQUESTER',false,d."id",now() FROM "Department" d WHERE d."code"='OPS';
INSERT INTO "User" ("email","name","passwordHash","role","isActive","departmentId","createdAt")
  SELECT 'real.user@example.test','Real user','existing-real-hash','APPROVER',true,d."id",now() FROM "Department" d WHERE d."code"='OPS';
INSERT INTO "PurchaseRequest" ("requestNumber","requesterId","itemName","description","quantity","unitPriceSatang","totalSatang","reason","category","status","updatedAt","submittedAt")
  SELECT 'PR-EXIST-1', u."id", 'Existing request', 'stored before the release', 1, 150000, 150000, 'existing', 'EQUIPMENT', 'SUBMITTED', now(), now() FROM "User" u WHERE u."email"='ploy@purchaseflow.test';
INSERT INTO "RequestHistory" ("requestId","actorId","action","fromStatus","toStatus")
  SELECT r."id", r."requesterId", 'SUBMITTED', 'DRAFT', 'SUBMITTED' FROM "PurchaseRequest" r WHERE r."requestNumber"='PR-EXIST-1';
INSERT INTO "ApprovalStep" ("requestId","stepNumber","approverId","status","updatedAt")
  SELECT r."id", 1, u."id", 'CURRENT', now() FROM "PurchaseRequest" r, "User" u WHERE r."requestNumber"='PR-EXIST-1' AND u."email"='real.user@example.test';
SQL
snapshot() {
  local sql="" t
  for t in Department User PurchaseRequest RequestHistory ApprovalStep Attachment Comment Notification; do
    [ -n "$sql" ] && sql="$sql UNION ALL "
    sql="${sql}SELECT '$t', count(*), coalesce(md5(string_agg((to_jsonb(x) - ARRAY['decidedByDelegateId','onBehalfOfId'])::text, ',' ORDER BY x.\"id\")),'-') FROM \"$t\" x"
  done
  psql "$PURL" -Atc "$sql"
}
existing() { psql "$PURL" -Atc "SELECT x.\"id\", md5((to_jsonb(x) - ARRAY['decidedByDelegateId','onBehalfOfId'])::text) FROM \"$1\" x ORDER BY x.\"id\""; }
for t in Department User PurchaseRequest RequestHistory ApprovalStep; do existing "$t" > "$TMP/before-$t.txt"; done
snapshot | tee "$TMP/before.txt"

# Synthetic seed passwords for this run only (the deployed job reads ADMIN_PASSWORD and DEMO_USER_PASSWORD from Secret Manager).
export ADMIN_PASSWORD="R$(openssl rand -hex 12)!a"
export DEMO_USER_PASSWORD="D$(openssl rand -hex 12)!b"
# SEED_DEFAULT_PASSWORD is cleared because a local server/.env (loaded by Prisma) may set it; the image excludes .env (.dockerignore).
job() {
  if DATABASE_URL="$URL" NODE_ENV=production TZ=Asia/Bangkok SEED_DEMO_DATA=true SEED_DEFAULT_PASSWORD="" \
    sh -c "npx prisma migrate deploy && npm run --silent prisma:seed:container" > "$TMP/job.log" 2>&1; then
    grep -E "Applying migration|applied|No pending|Seeded" "$TMP/job.log"; echo "job exit=0"
  else cat "$TMP/job.log"; echo "job exit=1 (failed)"; fail=1; fi
}
echo
fail=0
echo "2. Migration job command, first run (NODE_ENV=production): prisma migrate deploy && seed"
job
echo
echo "3. Existing rows are unchanged; only missing objects were added"
for t in Department User PurchaseRequest RequestHistory ApprovalStep; do
  existing "$t" > "$TMP/after-$t.txt"
  missing="$(comm -23 "$TMP/before-$t.txt" "$TMP/after-$t.txt" | wc -l)"
  added="$(comm -13 "$TMP/before-$t.txt" "$TMP/after-$t.txt" | wc -l)"
  echo "$t: existing rows changed or removed: $missing; rows added: $added"
  [ "$missing" = 0 ] || fail=1
done
q "SELECT 'admin keeps its changed name and password hash: '||(name='Admin (changed)' AND \"passwordHash\"='existing-admin-hash') FROM \"User\" WHERE email='admin@purchaseflow.test'"
q "SELECT 'deactivated demo requester stays deactivated with its hash: '||(NOT \"isActive\" AND \"passwordHash\"='existing-ploy-hash') FROM \"User\" WHERE email='ploy@purchaseflow.test'"
q "SELECT 'IT department keeps its changed name: '||(name='Renamed IT by an administrator') FROM \"Department\" WHERE code='IT'"
CREATED="$(q "SELECT coalesce(string_agg(email, ',' ORDER BY email),'') FROM \"User\" WHERE \"passwordHash\" NOT LIKE 'existing-%'")"
EXPECTED_CREATED="malee@purchaseflow.test,nattapong@purchaseflow.test,somchai@purchaseflow.test"
echo "accounts created by the seed: $CREATED"
if [ "$CREATED" = "$EXPECTED_CREATED" ]; then echo "created accounts are exactly the 3 missing demo accounts"; else echo "UNEXPECTED created accounts, expected $EXPECTED_CREATED"; fail=1; fi
q "SELECT 'new tables: '||string_agg(table_name, ', ' ORDER BY table_name) FROM information_schema.tables WHERE table_name IN ('AuditEvent','Delegation')"
snapshot > "$TMP/after1.txt"
echo
echo "4. Migration job command, second run: nothing changes"
job
snapshot > "$TMP/after2.txt"
if diff "$TMP/after1.txt" "$TMP/after2.txt" >/dev/null; then echo "second run: same count and checksum in every table"; else echo "SECOND RUN CHANGED ROWS"; diff "$TMP/after1.txt" "$TMP/after2.txt" || true; fail=1; fi
echo
echo "5. Built server with NODE_ENV=production and APP_COMMIT=$COMMIT, then deploy/smoke_test.py"
echo "Building server and client from the source under test (commit $COMMIT)"
rm -rf dist "$ROOT/client/dist"
npx prisma generate > "$TMP/build.log" 2>&1 && npm run --silent build >> "$TMP/build.log" 2>&1 && npm --prefix "$ROOT/client" run --silent build >> "$TMP/build.log" 2>&1 || { cat "$TMP/build.log"; echo "BUILD FAILED"; exit 1; }
echo "built: server/dist/index.js $(stat -c %y dist/index.js | cut -d. -f1), client/dist/index.html $(stat -c %y "$ROOT/client/dist/index.html" | cut -d. -f1)"
DATABASE_URL="$URL" NODE_ENV=production TZ=Asia/Bangkok PORT="$PORT_R" APP_COMMIT="$COMMIT" STATIC_DIR="$ROOT/client/dist" \
  CLIENT_ORIGIN="http://localhost:$PORT_R" node dist/index.js > "$TMP/server.log" 2>&1 &
SERVER_PID=$!
for _ in $(seq 1 30); do curl -fs "http://localhost:$PORT_R/api/health" >/dev/null 2>&1 && break; sleep 1; done
echo "GET /api/ready -> $(curl -s "http://localhost:$PORT_R/api/ready")"
echo "GET /api/version -> $(curl -s "http://localhost:$PORT_R/api/version")"
# The smoke account is a demo requester the seed just created; its password is the synthetic one generated above.
EXPECTED_COMMIT="$COMMIT" SMOKE_EMAIL="nattapong@purchaseflow.test" SMOKE_PASSWORD="$DEMO_USER_PASSWORD" \
  python3 "$ROOT/deploy/smoke_test.py" "http://localhost:$PORT_R" || fail=1
echo
if [ "$fail" = 0 ]; then echo "REHEARSAL PASSED (local only)"; else echo "REHEARSAL FAILED"; exit 1; fi
