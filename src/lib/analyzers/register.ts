import type { Result } from "#lib/utils/try-catch.ts";

/*type AnalyzerTestResult = {
    name: string;
    description: string;
};
type AnalyzerScanResult = {
    successfulScan: AnalyzerTestResult[];
    failedScan: AnalyzerTestResult[];
};*/
export type DependencyHierarchy = {
    name: string;
    license: string | null;
    dependency: DependencyHierarchy[] | null;
    fail: boolean;
    // true: compatible with parent license, false: incompatible, null: unknown
    compatible: boolean | null;
};
export type AnalyzerType = (input: Map<string, string>, graph: DependencyHierarchy) => Promise<Result<DependencyHierarchy, string>>;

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

export function getValidAnalyzers(heuristics: string[]): AnalyzerInput[] {
    return analyzers.filter((v) => getValidFilesFromAnalyzer(heuristics, v).length > 0);
}

export function getValidFilesFromAnalyzer(heuristics: string[], provider: AnalyzerInput) {
    const files: string[] = [];
    for (const src of heuristics) {
        for (const candidate of provider.match) {
            const regMatch = src.match(candidate);
            if (regMatch !== null && regMatch.filter((e) => e !== null && e !== undefined).length > 0) files.push(src);
        }
    }
    return files;
}