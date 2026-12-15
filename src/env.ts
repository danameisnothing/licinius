import { defineEnvVars } from "@sveltejs/kit/env";

export const variables = defineEnvVars({
    GITHUB_API_KEY: {
        description: 'GitHub API key for querying Git repositories hosted on GitHub via GitHub\'s REST API'
    }
});