import type { Actions } from './$types';
import { tryCatch } from '#lib/utils/try-catch.ts';
import { fail } from '@sveltejs/kit';

export const actions = {
    submit: async ({ request }) => {
        const { data: res, err } = await tryCatch(request.formData());
        if (err) return fail(400, "Invalid form data format received");

        const target_url = res.get("repo_url");
        if (!target_url) return fail(400, {
            generic_error: true,
            message: "Required `repo_url` field not specified / `repo_url` field is empty",
            url: target_url
        });
        // TODO: more comprehensive URL parsing!
        if (!URL.parse(target_url.toString())) return fail(400, {
            generic_error: true,
            message: "Invalid URL format received",
            url: target_url
        });

        await new Promise((resolve) => setTimeout(resolve, 1000));

        return {
            success: true,
            test: URL.parse(target_url.toString()),
            url: target_url
        };
    }
} satisfies Actions;