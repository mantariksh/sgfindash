import { ensureIndexes } from '#/db/collections';
import { closeMongo } from '#/db/mongo';

/** `pnpm db:indexes` — run once against a freshly provisioned database. */
async function main() {
	await ensureIndexes();
	console.log('Indexes are up to date.');
}

main()
	.catch((error) => {
		console.error(error);
		process.exitCode = 1;
	})
	.finally(closeMongo);
