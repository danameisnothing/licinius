import { MongoClient, type Db } from 'mongodb';

import { MONGODB_URI, MONGODB_DBNAME } from '$app/env/private';

// inspiration from : https://github.com/bberkay/sveltekit-mongodb/
let client: MongoClient | null = null;
let connecting: Promise<MongoClient> | null = null;

async function getClient(): Promise<MongoClient> {
	if (client) return client;
	if (connecting === null) {
		connecting = new MongoClient(MONGODB_URI)
			.connect()
			.then((connected) => {
				client = connected;
				return connected;
			})
			.catch((err) => {
				connecting = null;
				throw err;
			});
	}
	return connecting;
}

export async function getDb(): Promise<Db> {
	const connected = await getClient();
	return connected.db(MONGODB_DBNAME);
}
