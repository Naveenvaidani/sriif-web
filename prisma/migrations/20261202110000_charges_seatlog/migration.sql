-- Per-startup add-on charges and seat allocation history (effective-dated).
ALTER TABLE "Startup" ADD COLUMN "charges" JSONB,
ADD COLUMN "seatLog" JSONB;
