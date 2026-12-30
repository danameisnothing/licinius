import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	GITHUB_API_KEY: {
		description: `GitHub API key for querying Git repositories hosted on GitHub via GitHub's REST API`
	},
	MONGODB_DBNAME: {
		description: 'MongoDB database name for connecting to MongoDB for persistent tasks'
	},
	MONGODB_USERNAME: {
		description: 'MongoDB username for connecting to MongoDB for persistent tasks'
	},
	MONGODB_PASSWORD: {
		description: 'MongoDB password for connecting to MongoDB for persistent tasks'
	},
	MONGODB_URI: {
		description: `MongoDB URL for connecting to MongoDB for persistent tasks`
	}
});
