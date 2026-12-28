import { parsePipRequirementsFile } from 'pip-requirements-js';
import { registerLanguageAnalyzer, type AnalyzerType } from "./register";
import parse from 'spdx-expression-parse';
import { tryCatch } from '#lib/utils/try-catch.ts';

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

                        // TODO: more comprehensive error handling (e.g. handle TimeoutError or NotAllowedError)
                        const {data: res_req, err: req_fail} = await tryCatch(fetch(`https://pypi.org/pypi/${pkg_name}/json`, {
                            method: 'GET',
                            headers: {
                                'Content-Type': 'application/json',
                                // https://discuss.python.org/t/pre-pep-user-agent-schema-for-http-requests-against-remote-package-indices/104006
                                'User-Agent': 'licinius-scanner/1.0.0 (testnow720@hotmail.com, https://github.com/danameisnothing/licinius)'
                            }
                        }));
                        if (req_fail) {
                            // TODO: more comprehensive return value and error! Or even throw an exception?
                            // TODO: retry!
                            return [null, ""];
                        }

                        const {data: res_dec, err: dec_fail} = await tryCatch(res_req.json());
                        if (dec_fail) {
                            // TODO: more comprehensive return value and error! Or even throw an exception?
                            // TODO: retry!
                            return false;
                        }

                        // The PyPI API sometimes doesn't even set `license` or `license_expression`, even when the webpage says otherwise (e.g. silero-vad)
                        // TODO: oh man, we have to check all of these fields for conflicting licenses
                        // https://pypi.org/project/django-geodata/ has Aladdin Free Public License (AFPL) AND MIT license, yet the repository only lists the MIT license. Confusing
                        // even though Trove classifiers are now deprecated, this is still a sign, like with the above package
                        const license_format = res_dec['info']['license'] ?? res_dec['info']['license_expression'] ?? (res_dec['info'] as string[]).filter((v) => v.toLowerCase().includes('License'));
                        console.log(license_format);
                        const license_parsed = parse(license_format);
                    }
                }
                break;
        }
    }
}

registerLanguageAnalyzer({id: 'python', fun: pythonPortionAnalyze, match: ['pyproject.toml', 'requirements.txt']});