CREATE TABLE "Department" (
  "id" SERIAL NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Department_code_key" ON "Department"("code");
CREATE UNIQUE INDEX "Department_code_lower_key" ON "Department"(LOWER("code"));
ALTER TABLE "User" ADD COLUMN "departmentId" INTEGER;
INSERT INTO "Department" ("code", "name", "isActive", "updatedAt") VALUES ('GENERAL', 'General', true, CURRENT_TIMESTAMP);
UPDATE "User" SET "departmentId" = (SELECT "id" FROM "Department" WHERE "code" = 'GENERAL');
ALTER TABLE "User" ALTER COLUMN "departmentId" SET NOT NULL;
ALTER TABLE "User" ADD CONSTRAINT "User_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
