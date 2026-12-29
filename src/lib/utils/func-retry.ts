import { sleep } from "./sleep";
import type { Result } from "./try-catch";

// simple retry from my older project : https://github.com/danameisnothing/srtgenparser/blob/master/utils/utils.go
export async function retryFunc<T>(func: (amt: number) => Promise<Result<T, string>>, retryMaxAmt: number, retryDelaySec: number): Promise<Result<T, string>> {
    for (let i = 0; i <= retryMaxAmt; i++) {
        // you need to explicitly check for null, like Go
        const {data, err} = await func(i + 1);
        if (err === null) return {data, err: null};
        
        if (i + 1 <= retryMaxAmt) await sleep(retryDelaySec);
        else return {data: null, err: err};
    }
    // we only get here because `retryMaxAmt` is 0, bruh
    return {data: null, err: 'Function did not get any retry amount'};
}