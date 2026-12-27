export type AnalyzerType = (input: Map<string, string>) => void;

type AnalyzerInput = {
    id: string;
    // https://stackoverflow.com/a/29690008
    fun: AnalyzerType;
    match: string[]; // matches files (e.g. pyproject.toml, requirements.txt)
};

const analyzers: AnalyzerInput[] = [];

export function registerLanguageAnalyzer(parm: AnalyzerInput): boolean {
    // to prevent HMR from re-adding to the list
    if (analyzers.filter((v) => v.id === parm.id).length > 0) {
        console.log('[WARN] Duplicate entries attempted to be registered, discarding...');
        return false;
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