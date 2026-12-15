// Source : https://gist.github.com/t3dotgg/a486c4ae66d32bf17c09c73609dacc5b
// Types for the result object with discriminated union
export type Success<T> = {
	data: T;
	err: null;
};

export type Failure<E> = {
	data: null;
	err: E;
};

export type Result<T, E = Error> = Success<T> | Failure<E>;

// Main wrapper function
export async function tryCatch<T, E = Error>(promise: Promise<T>): Promise<Result<T, E>> {
	try {
		const data = await promise;
		return { data, err: null };
	} catch (err) {
		return { data: null, err: err as E };
	}
}
