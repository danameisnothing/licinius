// inspiration : https://github.com/open-webui/open-webui/blob/main/src/lib/constants.ts
export const LICINIUS_APP_NAME: string = 'Licinius';
export const LICINIUS_SUPPORTED_PROVIDERS: string[] = ['github.com'];
// this is for the initial surface scan of a repository
// these strings are passed to String.includes(X.toLowerCase())
export const LICINIUS_SUPPORTED_FILES_SEARCH: string[] = [
	'LICENSE',
	'COPYING',
	'requirements.txt',
	'package.json'
];
