import type { Actions } from './$types';
import { tryCatch } from '#lib/utils/try-catch.ts';
import { fail } from '@sveltejs/kit';
import { GITHUB_API_KEY } from '$app/env/private';

export const actions = {
    submit: async ({ request }) => {
        const { data: res, err } = await tryCatch(request.formData());
        if (err) return fail(400, "Invalid form data format received");

        // TODO: maybe change generic_error type to a string, so we could parse it better on the frontend, and style accordingly?
        const target_url = res.get("repo_url");
        if (!target_url) return fail(400, {
            generic_error: true,
            message: "Required `repo_url` field not specified / `repo_url` field is empty",
            url: target_url
        });
        const parsed = URL.parse(target_url.toString());
        if (!parsed) return fail(400, {
            generic_error: true,
            message: "Invalid URL format received",
            url: target_url
        });
        if (parsed.port !== '') return fail(400, {
            generic_error: true,
            message: "Invalid port specified",
            url: target_url
        });
        // https://stackoverflow.com/a/13673475
        // TODO: constants for providers somehow?
        // TODO: support GitLab
        // TODO: this just won't support independent Git providers?
        if (parsed.hostname !== "github.com") return fail(400, {
            generic_error: true,
            message: "Unsupported Git provider, only `github.com` is supported as a provider",
            url: target_url
        });

        console.log(URL.parse(target_url.toString()));
        console.log(GITHUB_API_KEY);

        await new Promise((resolve) => setTimeout(resolve, 1000));

        return {
            success: true,
            url: target_url
        };
    }
} satisfies Actions;