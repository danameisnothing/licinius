import { parsePipRequirementsFile } from 'pip-requirements-js';
import { registerLanguageAnalyzer, type AnalyzerType } from "./register";
import parse from 'spdx-expression-parse';
import { tryCatch } from '#lib/utils/try-catch.ts';
import type { Result } from '#lib/utils/try-catch.ts';
import { retryFunc } from '#lib/utils/func-retry.ts';
import { LICINIUS_SCANNER_RETRY_AMT, LICINIUS_SCANNER_RETRY_DELAY_SEC } from '#lib/constants/constants.ts';

// only relevant ones, really
type PyPIInfoField = {
    classifiers: string[];
    license: string | null;
    license_expression: string | null;
};
type PyPIResponse = {
    info: PyPIInfoField;
};

async function fetchPythonPackage(name: string): Promise<Result<PyPIResponse, string>> {
    const {data: res_req, err: err_res} = await retryFunc(async (ret_amt) => {
        // TODO: more comprehensive error handling (e.g. handle TimeoutError or NotAllowedError)
        const {data, err} = await tryCatch(fetch(`https://pypi.org/pypi/${name}/json`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                // https://discuss.python.org/t/pre-pep-user-agent-schema-for-http-requests-against-remote-package-indices/104006
                'User-Agent': 'licinius-scanner/1.0.0 (testnow720@hotmail.com, https://github.com/danameisnothing/licinius)'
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
            license_expression: res_dec['info']['license_expression']
        }
    }, err: null};
}

const pythonPortionAnalyze: AnalyzerType = async (input) => {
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
                        console.log(`[DEBUG] Found package candidate '${pkg_name}'`);

                        const {data: fetch_res, err: err_fetch} = await fetchPythonPackage(pkg_name);
                        if (err_fetch !== null) {
                            // TODO: don't actually do this! skip this package!
                            return {data: null, err: ""};
                        }

                        // The PyPI API sometimes doesn't even set `license` or `license_expression`, even when the webpage says otherwise (e.g. silero-vad)
                        // TODO: oh man, we have to check all of these fields for conflicting licenses
                        // https://pypi.org/project/django-geodata/ has Aladdin Free Public License (AFPL) AND MIT license, yet the repository only lists the MIT license. Confusing
                        // even though Trove classifiers are now deprecated, this is still a sign, like with the above package

                        // in the info.classifier field
                        // don't know if this could be not specified on the API result or not
                        const license_sig_info = fetch_res.info.classifiers.filter((v) => v.toLowerCase().includes('License')).at(0);
                        //if (!license_sig_info)
                    }
                }
                break;
            default:
                // TODO: proper return!
                return {data: null, err: ""};
        }
    }
    // TODO: proper return!
    return {data: null, err: ""};
}

registerLanguageAnalyzer({id: 'python', fun: pythonPortionAnalyze, match: ['pyproject.toml', 'requirements.txt']});