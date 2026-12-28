import { parsePipRequirementsFile } from 'pip-requirements-js';
import { registerLanguageAnalyzer, type AnalyzerType } from "./register";
import parse from 'spdx-expression-parse';
import { tryCatch } from '#lib/utils/try-catch.ts';
import { retryFunc } from '#lib/utils/func-retry.ts';
import { LICINIUS_SCANNER_RETRY_AMT, LICINIUS_SCANNER_RETRY_DELAY_SEC } from '#lib/constants/constants.ts';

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

                        const [res_req, err] = await retryFunc(async (ret_amt) => {
                            // TODO: more comprehensive error handling (e.g. handle TimeoutError or NotAllowedError)
                            const {data, err} = await tryCatch(fetch(`https://pypi.org/pypi/${pkg_name}/json`, {
                                method: 'GET',
                                headers: {
                                    'Content-Type': 'application/json',
                                    // https://discuss.python.org/t/pre-pep-user-agent-schema-for-http-requests-against-remote-package-indices/104006
                                    'User-Agent': 'licinius-scanner/1.0.0 (testnow720@hotmail.com, https://github.com/danameisnothing/licinius)'
                                }
                            }));
                            if (err) return [null, `Failed to fetch Python package '${pkg_name}' from PyPI API`];

                            return [data, null];
                        }, LICINIUS_SCANNER_RETRY_AMT, LICINIUS_SCANNER_RETRY_DELAY_SEC);

                        // TODO: handle! we shouldn't return over this, continue scanning the packages!
                        if (err) console.log("bruh");
                        // TODO: return the same as above! this is just a placeholder to satisfy the linter!
                        // this shouldn't happen... I think?
                        if (!res_req) return [null, ""];

                        const {data: res_dec, err: dec_fail} = await tryCatch(res_req.json());
                        // TODO: handle! we shouldn't return over this, continue scanning the packages!
                        // we can't get the source repository destination if the API call itself returned unusable data...
                        if (dec_fail) console.log("bruh");

                        // The PyPI API sometimes doesn't even set `license` or `license_expression`, even when the webpage says otherwise (e.g. silero-vad)
                        // TODO: oh man, we have to check all of these fields for conflicting licenses
                        // https://pypi.org/project/django-geodata/ has Aladdin Free Public License (AFPL) AND MIT license, yet the repository only lists the MIT license. Confusing
                        // even though Trove classifiers are now deprecated, this is still a sign, like with the above package
                        const license_sig_single = res_dec['info']['license'];
                        const license_sig_expr = res_dec['info']['license_expression'];
                        // in the info.classifier field
                        // don't know if this could be not specified on the API result or not
                        const license_sig_info = (res_dec['info'] as string[]).filter((v) => v.toLowerCase().includes('License')).at(0);
                        //if (!license_sig_info)
                    }
                }
                break;
            default:
                // TODO: return
                break;
        }
    }
    // TODO: proper return!
    return [null, ""];
}

registerLanguageAnalyzer({id: 'python', fun: pythonPortionAnalyze, match: ['pyproject.toml', 'requirements.txt']});