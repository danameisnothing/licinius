import type { ServerInit } from '@sveltejs/kit/hooks';

import { connect } from '#lib/db/mongo.ts';

// https://svelte.dev/docs/kit/hooks#init
export const init: ServerInit = async () => {
    // TODO: maybe retry using our retry function?
    const { err } = await connect();
    if (err !== null) throw new Error('Failed to establish connection to MongoDB');
};
