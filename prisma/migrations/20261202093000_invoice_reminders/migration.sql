-- Log of automatic payment reminders per invoice.
ALTER TABLE "Invoice" ADD COLUMN "reminders" JSONB;
