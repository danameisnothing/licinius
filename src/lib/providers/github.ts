import { Octokit } from 'octokit';
import { tryCatch } from '#lib/utils/try-catch.ts';

type InitParameters = {
	api_key: string;
};
type RepoParameters = {
	owner: string;
	repo: string;
};
type FileResult = {
    code: GitHubResponseError;
    value: string[] | null;
};

export enum GitHubResponseError {
    Success,
    RepoFetchUnknownError,
    RepoNotFound,
    TreeFetchUnknownError,
};

// https://github.com/open-webui/open-webui/blob/main/src/lib/utils/audio.ts#L14
export class GitHubProvider {
	private octokit: Octokit;
	private last_quota: number;
    private owner_target: string;
    private repo_target: string;

	constructor({ api_key }: InitParameters) {
		this.octokit = new Octokit({
			auth: api_key
		});
        // placeholders
		this.last_quota = 0;
        this.owner_target = "";
        this.repo_target = "";
	}

    public get quotaRemaining(): number {
        return this.last_quota;
    }

    public async setTargetRepo({ owner, repo }: RepoParameters): Promise<undefined> {

    }

	public async getFiles({ owner, repo }: FileParameters): Promise<FileResult> {
        const {data: res_repo, err: repo_fail} = await tryCatch(this.octokit.rest.repos.get({
			owner: owner,
			repo: repo
		}));
        this.last_quota = Number.parseInt(res_repo?.headers['x-ratelimit-remaining']!);
        // yikes : https://dev.to/maafaishal/ts-expect-error-over-ts-ignore-in-typescript-5140
        // @ts-expect-error
        if (repo_fail && repo_fail.status === 404) return {
            code: GitHubResponseError.RepoNotFound,
            value: null
        };
        else if (repo_fail) return {
            code: GitHubResponseError.RepoFetchUnknownError,
            value: null
        };

        // TODO: research if this REST API differentiate between GPL-2.0-only and GPL-2.0-or-later and the like?
        const {data: res_files, err: tree_fail} = await tryCatch(this.octokit.rest.git.getTree({
			owner: owner,
			repo: repo,
			tree_sha: res_repo!.data.default_branch, // neat, "The SHA1 value *or ref (branch or tag) name of the tree*."
			recursive: 'true' // FIXME: is this required?
		}));
        this.last_quota = Number.parseInt(res_files?.headers['x-ratelimit-remaining']!);
        if (tree_fail) return {
            code: GitHubResponseError.TreeFetchUnknownError,
            value: null
        };
        /* TODO:
        https://bobbyhadz.com/blog/javascript-includes-case-insensitive
		const candidates = tree.filter((e) => {
            const cand = e.path.toLowerCase();
            return e.type === 'blob' && (cand.includes("LICENSE".toLowerCase()) || cand.includes("COPYING".toLowerCase()) || cand.includes("requirements.txt"))
        });
        console.log(res_files.data.sha);*/

        return {
            code: GitHubResponseError.Success,
            value: res_files.data.tree.map(e => e.path)
        };
    }
}

// some kind of register function here
// e.g. registerProvider(GitHubProvider, 'github.com');
