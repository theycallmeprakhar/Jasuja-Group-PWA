DELETE FROM "occupancies"
WHERE lower("email") = 'simgaoptimaind@gmail.com'
   OR "user_id" IN (
     SELECT "id" FROM "user" WHERE lower("email") = 'simgaoptimaind@gmail.com'
   );--> statement-breakpoint
UPDATE "units"
SET "occupancy_status" = 'vacant'
WHERE "occupancy_status" = 'occupied'
  AND NOT EXISTS (
    SELECT 1 FROM "occupancies" WHERE "occupancies"."unit_id" = "units"."id"
  );--> statement-breakpoint
UPDATE "memberships"
SET "role" = 'builder', "status" = 'active'
WHERE "user_id" IN (
  SELECT "id" FROM "user" WHERE lower("email") = 'simgaoptimaind@gmail.com'
);
