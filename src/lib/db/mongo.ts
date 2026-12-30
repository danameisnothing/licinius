import { MongoClient } from 'mongodb';

import { tryCatch, type Result } from '#lib/utils/try-catch.ts';
import { MONGODB_URI, MONGODB_DBNAME } from '$app/env/private';

// inspiration from : https://github.com/bberkay/sveltekit-mongodb/
const mongodb = new MongoClient(MONGODB_URI);

export const connect = async (): Promise<Result<MongoClient, Error>> => await tryCatch(mongodb.connect());
export const db = () => mongodb.db(MONGODB_DBNAME);