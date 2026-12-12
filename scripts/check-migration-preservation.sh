#!/usr/bin/env bash
# F-18 AC-432 and F-16 AC-357 area: the additive migrations keep existing rows and apply cleanly.
# Builds a throwaway database at the state before F-18 (20261130100000), stores rows in every pre-existing table (incl. decided and pending ApprovalStep rows),
# applies the remaining migrations (audit event, delegation), then compares count and checksum of all pre-existing columns and checks the new objects.
set -euo pipefail
cd "$(dirname "$0")/../server"
DB="mig_check_$$"
TMP="$(mktemp -d)"
BEFORE_LAST="20261130100000_add_reopened_history"
# MIG_PG_SOCKET (optional): unix socket directory, for a local server that only accepts peer authentication.
if [ -n "${MIG_PG_SOCKET:-}" ]; then URL="postgresql://$(whoami)@localhost/${DB}?schema=public&host=${MIG_PG_SOCKET}"; export PGHOST="$MIG_PG_SOCKET"
else URL="postgresql://$(whoami)@localhost:5432/${DB}?schema=public"; fi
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
echo "2. Store rows in the old shape (every table that exists before the F-18/F-16 migrations)"
psql "$DB" -q -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO "Department" ("code","name","isActive","createdAt","updatedAt") VALUES ('MIG','Migration check',true,now(),now());
INSERT INTO "User" ("email","name","passwordHash","role","isActive","departmentId","createdAt")
  SELECT 'mig-requester@test.local','Mig requester','x','REQUESTER',true,d."id",now() FROM "Department" d WHERE d."code"='MIG';
INSERT INTO "User" ("email","name","passwordHash","role","isActive","departmentId","createdAt")
  SELECT 'mig-approver@test.local','Mig approver','x','APPROVER',true,d."id",now() FROM "Department" d WHERE d."code"='MIG';
INSERT INTO "User" ("email","name","passwordHash","role","isActive","departmentId","createdAt")
  SELECT 'mig-approver2@test.local','Mig approver 2','x','APPROVER',true,d."id",now() FROM "Department" d WHERE d."code"='MIG';
INSERT INTO "PurchaseRequest" ("requestNumber","requesterId","itemName","description","quantity","unitPriceSatang","totalSatang","reason","category","status","updatedAt","submittedAt")
  SELECT 'MIG-0001', u."id", 'Old request', 'stored before the migrations', 2, 10050, 20100, 'old reason', 'EQUIPMENT', 'SUBMITTED', now(), now() FROM "User" u WHERE u."email"='mig-requester@test.local';
INSERT INTO "PurchaseRequest" ("requestNumber","requesterId","itemName","description","quantity","unitPriceSatang","totalSatang","status","rejectionReason","updatedAt","submittedAt","decidedAt")
  SELECT 'MIG-0002', u."id", 'Old rejected request', 'stored before the migrations', 1, 500, 500, 'REJECTED', 'old rejection', now(), now(), now() FROM "User" u WHERE u."email"='mig-requester@test.local';
INSERT INTO "RequestHistory" ("requestId","actorId","action","fromStatus","toStatus","comment")
  SELECT r."id", r."requesterId", 'SUBMITTED', 'DRAFT', 'SUBMITTED', 'old history comment' FROM "PurchaseRequest" r WHERE r."requestNumber"='MIG-0001';
INSERT INTO "RequestHistory" ("requestId","actorId","action","fromStatus","toStatus")
  SELECT r."id", r."requesterId", 'SUBMITTED', 'DRAFT', 'SUBMITTED' FROM "PurchaseRequest" r WHERE r."requestNumber"='MIG-0002';
-- approval steps: step 1 decided (APPROVED), step 2 pending (CURRENT) on MIG-0001; step 3 PLANNED; one REJECTED step on MIG-0002
INSERT INTO "ApprovalStep" ("requestId","stepNumber","approverId","status","decidedAt","decisionComment","updatedAt")
  SELECT r."id", 1, u."id", 'APPROVED', now(), 'approved before migration', now() FROM "PurchaseRequest" r, "User" u WHERE r."requestNumber"='MIG-0001' AND u."email"='mig-approver@test.local';
INSERT INTO "ApprovalStep" ("requestId","stepNumber","approverId","status","updatedAt")
  SELECT r."id", 2, u."id", 'CURRENT', now() FROM "PurchaseRequest" r, "User" u WHERE r."requestNumber"='MIG-0001' AND u."email"='mig-approver2@test.local';
INSERT INTO "ApprovalStep" ("requestId","stepNumber","approverId","status","updatedAt")
  SELECT r."id", 3, u."id", 'PLANNED', now() FROM "PurchaseRequest" r, "User" u WHERE r."requestNumber"='MIG-0001' AND u."email"='mig-requester@test.local';
INSERT INTO "ApprovalStep" ("requestId","stepNumber","approverId","status","decidedAt","decisionComment","updatedAt")
  SELECT r."id", 1, u."id", 'REJECTED', now(), 'rejected before migration', now() FROM "PurchaseRequest" r, "User" u WHERE r."requestNumber"='MIG-0002' AND u."email"='mig-approver@test.local';
INSERT INTO "Attachment" ("requestId","fileName","fileType","sizeBytes","content","uploadedById")
  SELECT r."id", 'old.pdf', 'application/pdf', 4, '\x25504446'::bytea, r."requesterId" FROM "PurchaseRequest" r WHERE r."requestNumber"='MIG-0001';
INSERT INTO "Comment" ("requestId","authorId","text")
  SELECT r."id", r."requesterId", 'old comment' FROM "PurchaseRequest" r WHERE r."requestNumber"='MIG-0001';
INSERT INTO "Notification" ("recipientId","requestId","actorId","type")
  SELECT u."id", r."id", r."requesterId", 'SUBMITTED' FROM "PurchaseRequest" r, "User" u WHERE r."requestNumber"='MIG-0001' AND u."email"='mig-approver@test.local';
SQL
# Count and md5 over ALL columns that exist before the migrations: each row is converted to jsonb and the two
# columns that F-16 adds (ApprovalStep.decidedByDelegateId, RequestHistory.onBehalfOfId) are removed before hashing,
# so any change to any pre-existing value in any pre-existing table shows up.
snapshot() {
  local sql="" t
  for t in Department User PurchaseRequest RequestHistory ApprovalStep Attachment Comment Notification; do
    [ -n "$sql" ] && sql="$sql UNION ALL "
    sql="${sql}SELECT '$t', count(*), coalesce(md5(string_agg((to_jsonb(x) - ARRAY['decidedByDelegateId','onBehalfOfId'])::text, ',' ORDER BY x.\"id\")),'-') FROM \"$t\" x"
  done
  psql "$DB" -Atc "$sql"
}
snapshot > "$TMP/before.txt"; cat "$TMP/before.txt"
echo "3. Apply all remaining migrations with the real migration folder"
DATABASE_URL="$URL" npx prisma migrate deploy 2>&1 | grep -E "Applying|applied|No pending|Error" 
snapshot > "$TMP/after.txt"
echo "4. Compare the rows (count and checksum per table)"
if diff "$TMP/before.txt" "$TMP/after.txt" >/dev/null; then echo "rows preserved: same count and checksum (all pre-existing columns) in every table"; else echo "ROWS CHANGED"; diff "$TMP/before.txt" "$TMP/after.txt"; exit 1; fi
echo "4b. New columns on the existing rows are NULL (nothing was backfilled)"
psql "$DB" -Atc "SELECT 'ApprovalStep rows with decidedByDelegateId not null: '||count(*) FROM \"ApprovalStep\" WHERE \"decidedByDelegateId\" IS NOT NULL"
psql "$DB" -Atc "SELECT 'RequestHistory rows with onBehalfOfId not null: '||count(*) FROM \"RequestHistory\" WHERE \"onBehalfOfId\" IS NOT NULL"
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
