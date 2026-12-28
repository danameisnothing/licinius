type AnalyzerTestResult = {
    name: string;
    description: string;
};
type AnalyzerScanResult = {
    successfulScan: AnalyzerTestResult[];
    failedScan: AnalyzerTestResult[];
};
type AnalyzerError = string | null;

export type AnalyzerType = (input: Map<string, string>) => Promise<[AnalyzerScanResult, AnalyzerError]>;

type AnalyzerInput = {
    id: string;
    // https://stackoverflow.com/a/29690008
    fun: AnalyzerType;
    match: string[]; // matches files (e.g. pyproject.toml, requirements.txt)
};

let analyzers: AnalyzerInput[] = [];

export function registerLanguageAnalyzer(parm: AnalyzerInput): boolean {
    // to prevent HMR from doubling the providers
    const duplicates = analyzers.filter((v) => v.id === parm.id);
    if (duplicates.length > 0) {
        console.log('[WARN] Duplicate entries attempted to be registered, discarding old entry...');
        // too lazy lmao
        analyzers = analyzers.filter((v) => v.id !== parm.id);
    }

    analyzers.push(parm);
    return true;
}

// TODO: takes an array of files, and returns multiple possible "providers"
export function getValidAnalyzers(heuristics: string[]): AnalyzerInput[] {
    return analyzers.filter((v) => {
        for (const src of heuristics) {
            for (const candidate of v.match) {
                if (candidate === src) return true;
            }
        }
    });
}