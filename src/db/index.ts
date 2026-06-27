import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

const pool = new Pool({
	// biome-ignore lint/style/noNonNullAssertion: <I don't care enough>
	connectionString: process.env.DATABASE_URL!,
});

export const db = drizzle(pool);
