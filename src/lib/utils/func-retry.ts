import { sleep } from "./sleep";

// simple retry from my older project : https://github.com/danameisnothing/srtgenparser/blob/master/utils/utils.go
export type RetryError = string | null;

export async function retryFunc<T>(func: (amt: number) => Promise<[T, RetryError]>, retryMaxAmt: number, retryDelaySec: number): Promise<[T, RetryError]> {
    for (let i = 0; i <= retryMaxAmt; i++) {
        const [res, err] = await func(i + 1);
        if (!err) return [res, null];
        
        if (i + 1 <= retryMaxAmt) await sleep(retryDelaySec);
        else return [null as T, err]
    }
    // we only get here because `retryMaxAmt` is 0, bruh
    return [null as T, "Function did not get any retry amount"];
}