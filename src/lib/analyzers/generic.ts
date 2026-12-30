import { identifyLicense } from 'license-similarity';
import { registerLanguageAnalyzer, type AnalyzerType } from "./register";

const genericPortionAnalyze: AnalyzerType = async (input, graph) => {
    for (const [k, v] of input) {
        const license = identifyLicense(v);
        if (license !== undefined) {
            console.log(`[GENERIC] Found license on file '${k}' as '${license}'`);
            graph.license = license;
            break;
        }
    }
    // TODO: return
    return {data: null, err: ''};
};

registerLanguageAnalyzer({id: 'generic', fun: genericPortionAnalyze, match: ['LICENSE(\..+)?', 'COPYING(\..+)?']});