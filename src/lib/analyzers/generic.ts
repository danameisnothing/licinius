import { identifyLicense } from 'license-similarity';
import { registerLanguageAnalyzer, type AnalyzerType } from "./register";

const genericPortionAnalyze: AnalyzerType = async (input) => {
    /*for (const [k, v] in input) {
    }*/
    // TODO: return
    return {data: null, err: ''};
};

registerLanguageAnalyzer({id: 'generic', fun: genericPortionAnalyze, match: ['LICENSE(\..+)?', 'COPYING(\..+)?']});