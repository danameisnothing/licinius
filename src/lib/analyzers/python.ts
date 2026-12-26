import { registerLanguageAnalyzer, type AnalyzerType } from "./register";

const pythonPortionAnalyze: AnalyzerType = async (input) => {
    // can't find any nice libraries for PyPI on npm, so we hand-roll our own
    input.forEach((v, k) => {
        console.log(k, v);
    });
}

registerLanguageAnalyzer({id: 'python', fun: pythonPortionAnalyze, match: ['pyproject.toml', 'requirements.txt']});