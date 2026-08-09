import { config } from 'dotenv';
import { type Db, MongoClient, ServerApiVersion } from 'mongodb';

// Vite only exposes VITE_-prefixed vars via import.meta.env, so server-side
// secrets are read from process.env. Values already present in the real
// environment (Netlify, CI) win — dotenv never overrides them.
config({ path: ['.env.local', '.env'], quiet: true });

const DEFAULT_DB_NAME = 'sgfindash';

function readUri(): string {
	const uri = process.env.MONGODB_URI;
	if (!uri) {
		throw new Error(
			'MONGODB_URI is not set. Copy .env.example to .env.local and fill it in.',
		);
	}
	return uri;
}

/**
 * A `MongoClient` is a connection pool, not a connection: one instance must be
 * shared by the whole process. Vite's dev server re-executes modules on HMR, so
 * the client is parked on `globalThis` to survive a reload instead of leaking a
 * new pool on every edit.
 */
const globalForMongo = globalThis as typeof globalThis & {
	__mongoClient?: MongoClient;
	__mongoConnectPromise?: Promise<MongoClient>;
};

function getClient(): MongoClient {
	if (!globalForMongo.__mongoClient) {
		globalForMongo.__mongoClient = new MongoClient(readUri(), {
			serverApi: {
				version: ServerApiVersion.v1,
				strict: true,
				deprecationErrors: true,
			},
		});
	}
	return globalForMongo.__mongoClient;
}

/**
 * Resolves to a connected client. The driver connects lazily on first
 * operation, so this exists only to surface connection failures eagerly and to
 * make sure concurrent callers share a single in-flight connect.
 */
export function connect(): Promise<MongoClient> {
	if (!globalForMongo.__mongoConnectPromise) {
		globalForMongo.__mongoConnectPromise = getClient()
			.connect()
			.catch((error) => {
				// Let the next caller retry rather than caching a rejected promise.
				globalForMongo.__mongoConnectPromise = undefined;
				throw error;
			});
	}
	return globalForMongo.__mongoConnectPromise;
}

export async function getDb(): Promise<Db> {
	const client = await connect();
	return client.db(process.env.MONGODB_DB || DEFAULT_DB_NAME);
}

/** Only for scripts and tests — long-running servers should keep the pool open. */
export async function closeMongo(): Promise<void> {
	await globalForMongo.__mongoClient?.close();
	globalForMongo.__mongoClient = undefined;
	globalForMongo.__mongoConnectPromise = undefined;
}
