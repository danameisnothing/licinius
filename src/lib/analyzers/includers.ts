import { registerLanguageAnalyzer } from './register';

import { genericPortionAnalyze } from '#lib/analyzers/generic.ts';
import { pythonPortionAnalyze } from '#lib/analyzers/python.ts';

// HACKHACK: for some reason Vercel Workflows don't recognize the earlier imports, so we switch to this
export function registerAnalyzers() {
    // order matters, we're trying to scan the license first
    registerLanguageAnalyzer({id: 'generic', fun: genericPortionAnalyze, match: ['LICENSE(\..+)?', 'COPYING(\..+)?']});
    registerLanguageAnalyzer({id: 'python', fun: pythonPortionAnalyze, match: ['pyproject.toml', 'requirements.txt']});
}