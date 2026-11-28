// Creates the first SRIIF admin on an empty database so someone can log in and onboard everyone else.
// Runs on every container start; does nothing once any admin exists or ADMIN_EMAIL is unset.
import { randomUUID } from "node:crypto";
import pg from "pg";

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
if (!email) process.exit(0);
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const { rows } = await client.query(`SELECT 1 FROM "User" WHERE role = 'admin' LIMIT 1`);
  if (rows.length === 0) {
    await client.query(
      `INSERT INTO "User" (id, name, email, role, designation, active) VALUES ($1, $2, $3, 'admin', 'SRIIF Admin', true) ON CONFLICT (email) DO NOTHING`,
      [randomUUID().slice(0, 8), process.env.ADMIN_NAME?.trim() || "SRIIF Admin", email],
    );
    console.log(`[bootstrap] created first admin ${email}`);
  }
} finally {
  await client.end();
}
