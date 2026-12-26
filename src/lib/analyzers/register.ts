export type AnalyzerType = (input: Map<string, string>) => void;

type AnalyzerInput = {
    id: string;
    // https://stackoverflow.com/a/29690008
    fun: AnalyzerType;
    match: string[]; // matches files (e.g. pyproject.toml, requirements.txt)
};

const analyzers: AnalyzerInput[] = [];

export function registerLanguageAnalyzer(parm: AnalyzerInput) {
    analyzers.push(parm);
}

// TODO: takes an array of files, and returns multiple possible "providers"
export function getValidAnalyzers(heuristics: string[]): AnalyzerInput[] {
    return analyzers.filter((v) => {
        for (let i = 0; i < heuristics.length; i++) {
            for (let j = 0; j < v.match.length; j++) {
                if (v.match.at(j) == heuristics.at(i)) return true;
            }
        }
    });
}