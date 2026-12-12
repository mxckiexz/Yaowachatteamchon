#!/usr/bin/env bash
# F-18 AC-432 and F-16 AC-357 area: the additive migrations keep existing rows and apply cleanly.
# Builds a throwaway database at the state before F-18 (20261210130000), stores rows, applies the remaining
# migrations (audit event, delegation), then compares the rows and checks the new tables, columns and indexes.
set -euo pipefail
cd "$(dirname "$0")/../server"
DB="mig_check_$$"
TMP="$(mktemp -d)"
BEFORE_LAST="20261130100000_add_reopened_history"
URL="postgresql://$(whoami)@localhost:5432/${DB}?schema=public"
cleanup() { dropdb --if-exists "$DB" >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap cleanup EXIT
createdb "$DB"
mkdir -p "$TMP/prisma/migrations"
cp prisma/schema.prisma "$TMP/prisma/schema.prisma"
cp prisma/migrations/migration_lock.toml "$TMP/prisma/migrations/"
for dir in prisma/migrations/*/; do
  name="$(basename "$dir")"
  if [[ "$name" < "$BEFORE_LAST" || "$name" == "$BEFORE_LAST" ]]; then cp -R "${dir%/}" "$TMP/prisma/migrations/"; fi
done
echo "1. Apply the migrations up to ${BEFORE_LAST}"
DATABASE_URL="$URL" npx prisma migrate deploy --schema "$TMP/prisma/schema.prisma" 2>&1 | tail -2
echo "2. Store rows in the old shape"
psql "$DB" -q -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO "Department" ("code","name","isActive","createdAt","updatedAt") VALUES ('MIG','Migration check',true,now(),now());
INSERT INTO "User" ("email","name","passwordHash","role","isActive","departmentId","createdAt")
  SELECT 'mig-requester@test.local','Mig requester','x','REQUESTER',true,d."id",now() FROM "Department" d WHERE d."code"='MIG';
INSERT INTO "User" ("email","name","passwordHash","role","isActive","departmentId","createdAt")
  SELECT 'mig-approver@test.local','Mig approver','x','APPROVER',true,d."id",now() FROM "Department" d WHERE d."code"='MIG';
INSERT INTO "PurchaseRequest" ("requestNumber","requesterId","itemName","description","quantity","unitPriceSatang","totalSatang","status","updatedAt","submittedAt")
  SELECT 'MIG-0001', u."id", 'Old request', 'stored before the migrations', 2, 10050, 20100, 'SUBMITTED', now(), now() FROM "User" u WHERE u."email"='mig-requester@test.local';
INSERT INTO "RequestHistory" ("requestId","actorId","action","fromStatus","toStatus")
  SELECT r."id", r."requesterId", 'SUBMITTED', 'DRAFT', 'SUBMITTED' FROM "PurchaseRequest" r WHERE r."requestNumber"='MIG-0001';
SQL
snapshot() { psql "$DB" -Atc "SELECT 'User', count(*), md5(string_agg(\"id\"||':'||\"email\"||':'||\"role\"||':'||\"isActive\", ',' ORDER BY \"id\")) FROM \"User\" UNION ALL SELECT 'Department', count(*), md5(string_agg(\"id\"||':'||\"code\"||':'||\"name\", ',' ORDER BY \"id\")) FROM \"Department\" UNION ALL SELECT 'PurchaseRequest', count(*), md5(string_agg(\"id\"||':'||\"requestNumber\"||':'||\"status\"||':'||\"totalSatang\", ',' ORDER BY \"id\")) FROM \"PurchaseRequest\" UNION ALL SELECT 'RequestHistory', count(*), md5(string_agg(\"id\"||':'||\"requestId\"||':'||\"action\", ',' ORDER BY \"id\")) FROM \"RequestHistory\""; }
snapshot > "$TMP/before.txt"; cat "$TMP/before.txt"
echo "3. Apply all remaining migrations with the real migration folder"
DATABASE_URL="$URL" npx prisma migrate deploy 2>&1 | grep -E "Applying|applied|No pending|Error" 
snapshot > "$TMP/after.txt"
echo "4. Compare the rows (count and checksum per table)"
if diff "$TMP/before.txt" "$TMP/after.txt" >/dev/null; then echo "rows preserved: same count and checksum in every table"; else echo "ROWS CHANGED"; diff "$TMP/before.txt" "$TMP/after.txt"; exit 1; fi
echo "5. New objects"
psql "$DB" -Atc "SELECT 'table AuditEvent: '||count(*) FROM information_schema.tables WHERE table_name='AuditEvent'"
psql "$DB" -Atc "SELECT 'table Delegation: '||count(*) FROM information_schema.tables WHERE table_name='Delegation'"
psql "$DB" -Atc "SELECT 'AuditEvent index: '||indexname FROM pg_indexes WHERE tablename='AuditEvent' ORDER BY indexname"
psql "$DB" -Atc "SELECT 'column '||table_name||'.'||column_name||' nullable='||is_nullable FROM information_schema.columns WHERE (table_name='ApprovalStep' AND column_name='decidedByDelegateId') OR (table_name='RequestHistory' AND column_name='onBehalfOfId') ORDER BY 1"
psql "$DB" -Atc "SELECT 'AuditEvent actor FK delete rule: '||rc.delete_rule FROM information_schema.referential_constraints rc JOIN information_schema.table_constraints tc ON tc.constraint_name=rc.constraint_name WHERE tc.table_name='AuditEvent'"
echo "6. An event and a delegation can be written after the migration"
psql "$DB" -q -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO "AuditEvent" ("action","actorId","targetType","targetId","contextJson")
  SELECT 'REQUEST_SUBMITTED', u."id", 'request', r."id", '{"fromStatus":"DRAFT","toStatus":"SUBMITTED"}'::jsonb FROM "User" u, "PurchaseRequest" r WHERE u."email"='mig-requester@test.local' AND r."requestNumber"='MIG-0001';
INSERT INTO "Delegation" ("delegatorId","delegateId","startDate","endDate")
  SELECT a."id", b."id", current_date, current_date FROM "User" a, "User" b WHERE a."email"='mig-approver@test.local' AND b."email"='mig-requester@test.local';
SQL
psql "$DB" -Atc "SELECT 'AuditEvent rows: '||count(*) FROM \"AuditEvent\""
echo "RESULT: ok"
