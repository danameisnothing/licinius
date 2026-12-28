// always forgot about this
// https://stackoverflow.com/a/39914235
export const sleep = (sec: number): Promise<null> => new Promise((res) => setTimeout(res, sec * 1e3));