import { parsePipRequirementsFile, parsePipRequirementsLine } from 'pip-requirements-js';
import parse from 'spdx-expression-parse';
import spdxCorrect from 'spdx-correct';
import { registerLanguageAnalyzer, type AnalyzerType, type DependencyHierarchy } from "./register";
import { tryCatch, type Result } from '#lib/utils/try-catch.ts';
import { retryFunc } from '#lib/utils/func-retry.ts';
import { emitEvent, nowISO } from '#lib/utils/stream-log.ts';
import { isLicenseCompatible } from '#lib/utils/license.ts';
import { LICINIUS_SCANNER_RETRY_AMT, LICINIUS_SCANNER_RETRY_DELAY_SEC, LICINUS_SCANNER_PYTHON_UA } from '#lib/constants/constants.ts';

// only relevant ones, really
type PyPIInfoField = {
    classifiers: string[];
    license: string | null;
    license_expression: string | null;
    project_url: string | null;
    requires_dist: string[] | null;
};
type PyPIResponse = {
    info: PyPIInfoField;
};

type PackageCache = {
    license: string | null;
    deps: string[] | null;
};

async function fetchPythonPackage(name: string): Promise<Result<PyPIResponse, string>> {
    const {data: res_req, err: err_res} = await retryFunc(async (ret_amt) => {
        // TODO: more comprehensive error handling (e.g. handle TimeoutError or NotAllowedError)
        const {data, err} = await tryCatch(fetch(`https://pypi.org/pypi/${name}/json`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'User-Agent': LICINUS_SCANNER_PYTHON_UA
            }
        }));
        if (err !== null) return {data: null, err: `Failed to fetch Python package '${name}' from PyPI API`};

        return {data, err: null};
    }, LICINIUS_SCANNER_RETRY_AMT, LICINIUS_SCANNER_RETRY_DELAY_SEC);

    if (err_res !== null) return {data: null, err: `Failed to fetch PyPI endpoint for package '${name}' ${LICINIUS_SCANNER_RETRY_AMT} times`};

    const {data: res_dec, err: dec_fail} = await tryCatch(res_req.json());
    // we can't get the source repository destination if the API call itself returned unusable data...
    if (dec_fail !== null) return {data: null, err: `PyPI API returned unusable data for package '${name}'`};

    return {data: {
        info: {
            classifiers: res_dec['info']['classifiers'],
            license: res_dec['info']['license'],
            license_expression: res_dec['info']['license_expression'],
            project_url: res_dec['info']['project_url'],
            requires_dist: res_dec['info']['requires_dist'],
        }
    }, err: null};
}

async function recurseScan(pkg_name: string, graph: DependencyHierarchy, cache: Map<string, PackageCache>, depth: number): Promise<boolean> {
    // TODO: make this configurable to the user
    if (depth >= 2) {
        //console.log('About to exceed max depth size, aborting');
        return false;
    }

    if (!cache.has(pkg_name)) {
        //console.log(`[PYTHON] Using non-cached package stats for package '${pkg_name}'`);

        const {data: fetch_res, err: err_fetch} = await fetchPythonPackage(pkg_name);
        if (err_fetch !== null) {
            // TODO: don't actually do this! skip this package! with logs too!
            return false;
        }

        // The PyPI API sometimes doesn't even set `license` or `license_expression`, even when the webpage says otherwise (e.g. silero-vad)
        // TODO: oh man, we have to check all of these fields for conflicting licenses
        // https://pypi.org/project/django-geodata/ has Aladdin Free Public License (AFPL) AND MIT license, yet the repository only lists the MIT license. Confusing
        // even though Trove classifiers are now deprecated, this is still a sign, like with the above package
        const license_sig_info = fetch_res.info.classifiers.filter((v) => v.toLowerCase().includes('License ::'.toLowerCase())).at(0);
        // Sometimes, there's no `license`, `license_expression`, nor `classifiers` fields (e.g. torchcodec)
        // in this case, our only option is to scan the repo by ourselves.
        // yikes
        // we trust license_expression, then the sig_info, then license
        // source : some article on PyPI I read, I forgor
        // this map() is only for license_sig_info lmao. hope there'll be no unforseen consequences
        // https://stackoverflow.com/a/71242061
        // the order of the array is intentional, we'll pick the more recommended existing metric (assuming memory serves me right)
        const truthy_val = [fetch_res.info.license_expression, license_sig_info, fetch_res.info.license].filter((e) => e !== null && e !== undefined).map((e) => e.trim().split("::").at(-1)!.trim()).at(0);
        if (truthy_val !== undefined && truthy_val.trim().length !== 0) {
            console.log(`[PYTHON] Added package '${pkg_name}'`);
            const norm = spdxCorrect(truthy_val);
            // just hack it together
            // FIXME: null norm
            // FIXME: license field as fallback dumps full license text instead of SPDX identifiers
            // FIXME: ISC License (ISCL)
            // FIXME: Public Domain
            /*if (norm === null || target.trim().length === 0) *///console.log(pkg_name, target, spdxCorrect(target));
            // I forgot this can overwrite dependencies...
            if (graph.dependency === null) graph.dependency = [];
            const compatible = isLicenseCompatible(graph.license, norm);
            			const graph_new_idx = graph.dependency.push({
                name: pkg_name,
                license: norm,
                dependency: null,
                fail: false,
                compatible
            }) - 1;

            if (compatible === false) {
                console.warn(`[PYTHON] Package '${pkg_name}' (${norm}) is incompatible with parent '${graph.name}' (${graph.license})`);
            }

            await emitEvent({
                type: 'dependency',
                name: pkg_name,
                license: norm,
                parent: graph.name,
                depth,
                cached: false,
                compatible,
                timestamp: nowISO()
            });

            cache.set(pkg_name, {
                license: norm,
                // @ts-expect-error
                deps: (fetch_res.info.requires_dist === null) ? null : fetch_res.info.requires_dist.map((v) => parsePipRequirementsLine(v)["name"]),
            });

            // end of the line for this branch
            if (fetch_res.info.requires_dist === null) {
                depth--;
                return false;
            }

            for (const dep of fetch_res.info.requires_dist) {
                // @ts-expect-error
                if (await recurseScan(parsePipRequirementsLine(dep)["name"], graph.dependency[graph_new_idx], cache, ++depth) !== true) depth--;
            }

            // TODO:
            return false;
        } else {
            // scrape repo because no license metadata
            console.log(`[PYTHON] Package '${pkg_name}' has no license on PyPI (best license val : '${truthy_val}')`);
            // TODO:
            return false;
        }
    } else {
        // yes TypeScript, I have checked before
        const cached = cache.get(pkg_name)!;
        // I forgot this can overwrite dependencies...
        if (graph.dependency === null) graph.dependency = [];
        const compatible = isLicenseCompatible(graph.license, cached.license);
        		const graph_new_idx = graph.dependency.push({
            name: pkg_name,
            license: cached.license,
            dependency: null,
            fail: false,
            compatible
        }) - 1;

        await emitEvent({
            type: 'dependency',
            name: pkg_name,
            license: cached.license,
            parent: graph.name,
            depth,
            cached: true,
            compatible,
            timestamp: nowISO()
        });

        // no deps left
        if (cached.deps === null) {
            depth--;
            return false;
        }

        for (const dep of cached.deps) {
            if (await recurseScan(dep, graph.dependency[graph_new_idx], cache, ++depth) !== true) depth--;
        }

        // TODO:
        return false;
    }
}

export const pythonPortionAnalyze: AnalyzerType = async (input, graph) => {
    // so we don't get banned from the PyPI API
    const pkgCache: Map<string, PackageCache> = new Map<string, PackageCache>();
    // can't find any nice libraries for PyPI on npm, so we hand-roll our own
    // https://stackoverflow.com/a/44570060
    for (const [k, v] of input) {
        switch (k) {
            case 'requirements.txt':
                // TODO: also do something about the min / max package version!
                for (const pkg of parsePipRequirementsFile(v)) {
                    if (pkg.hasOwnProperty("name")) {
                        // @ts-expect-error
                        const pkg_name = pkg['name'] as string;
                        console.log(`[PYTHON] Found package candidate '${pkg_name}'`);

                        // TypeScript doesn't warn you if you forgot an await...
                        await recurseScan(pkg_name, graph, pkgCache, 0);
                    }
                }

                console.log(JSON.stringify(graph));
                break;
            default:
                // TODO: proper return!
                return {data: null, err: ""};
        }
    }
    // TODO: proper return!
    return {data: null, err: ""};
};