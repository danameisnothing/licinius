import { Octokit } from 'octokit';
import { tryCatch } from '#lib/utils/try-catch.ts';

type InitParameters = {
	api_key: string;
};
type RepoParameters = {
	owner: string;
	repo: string;
};
export type FilesResult = {
    code: GitHubResponseError;
    value: string[] | null;
};
export type FileContentResult = {
    code: GitHubResponseError;
    value: string | null;
}

export enum GitHubResponseError {
    Success,
    RepoFetchUnknownError,
    RepoNotFound,
    TreeFetchUnknownError,
    ContentFetchUnknownError
};

// TODO: LOGGING! at least `console.log()`!
// https://github.com/open-webui/open-webui/blob/main/src/lib/utils/audio.ts#L14
export class GitHubProvider {
	private octokit: Octokit;
	private last_quota: number;
    private owner_target: string;
    private repo_target: string;
    private main_branch: string;

	constructor({ api_key }: InitParameters) {
		this.octokit = new Octokit({
			auth: api_key
		});
        // placeholders
        // TODO: replace with classes or something?
		this.last_quota = 0;
        this.owner_target = "";
        this.repo_target = "";
        this.main_branch = "";
	}

    public get quotaRemaining(): number {
        return this.last_quota;
    }

    public async setTargetRepo({ owner, repo }: RepoParameters): Promise<GitHubResponseError> {
        const {data: res_repo, err: repo_fail} = await tryCatch(this.octokit.rest.repos.get({
			owner: owner,
			repo: repo
		}));
        this.last_quota = Number.parseInt(res_repo?.headers['x-ratelimit-remaining']!);

        // yikes : https://dev.to/maafaishal/ts-expect-error-over-ts-ignore-in-typescript-5140
        // @ts-expect-error
        if (repo_fail !== null && repo_fail.status === 404) return GitHubResponseError.RepoNotFound;
        else if (repo_fail !== null) return GitHubResponseError.RepoFetchUnknownError;

        this.owner_target = owner;
        this.repo_target = repo;
        this.main_branch = res_repo.data.default_branch;

        return GitHubResponseError.Success;
    }

	public async getFiles(): Promise<FilesResult> {
        // TODO: improve check method!
        if (this.main_branch === '' || this.owner_target === '' || this.repo_target === '') return {
            code: GitHubResponseError.RepoFetchUnknownError,
            value: null
        };

        // TODO: research if this REST API differentiate between GPL-2.0-only and GPL-2.0-or-later and the like?
        const {data: res_files, err: tree_fail} = await tryCatch(this.octokit.rest.git.getTree({
			owner: this.owner_target,
			repo: this.repo_target,
			tree_sha: this.main_branch, // neat, "The SHA1 value *or ref (branch or tag) name of the tree*."
			recursive: 'true' // FIXME: is this required?
		}));
        this.last_quota = Number.parseInt(res_files?.headers['x-ratelimit-remaining']!);
        if (tree_fail !== null) return {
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
            value: res_files.data.tree.filter(e => e.type === 'blob').map(e => e.path)
        };
    }

    public async getContent(file_name: string): Promise<FileContentResult> {
        const {data: content, err: file_fail} = await tryCatch(this.octokit.rest.repos.getContent({
			owner: this.owner_target,
			repo: this.repo_target,
			path: file_name, // neat, "The SHA1 value *or ref (branch or tag) name of the tree*."
            ref: this.main_branch
		}));
        this.last_quota = Number.parseInt(content?.headers['x-ratelimit-remaining']!);
        if (file_fail !== null) return {
            code: GitHubResponseError.ContentFetchUnknownError,
            value: null
        }

        return {
            code: GitHubResponseError.Success,
            // huh : https://www.digitalocean.com/community/tutorials/how-to-encode-and-decode-strings-with-base64-in-javascript#decoding-a-base64-string-with-atob
            // @ts-expect-error
            value: atob(content.data['content'])
        }
    }
}

// some kind of register function here
// e.g. registerProvider(GitHubProvider, 'github.com');
