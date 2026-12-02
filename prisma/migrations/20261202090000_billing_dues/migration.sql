-- Monthly dues, tax invoice details and online payment state on invoices; optional autopay on startups.
ALTER TABLE "Invoice" ADD COLUMN "billDate" TEXT,
ADD COLUMN "buyerGstin" TEXT,
ADD COLUMN "gateway" JSONB,
ADD COLUMN "month" TEXT,
ADD COLUMN "pos" TEXT;

ALTER TABLE "Startup" ADD COLUMN "autopay" JSONB;
