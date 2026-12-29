// inspiration : https://github.com/open-webui/open-webui/blob/main/src/lib/constants.ts
export const LICINIUS_APP_NAME: string = 'Licinius';
// TODO: do something about this!
export const LICINIUS_SUPPORTED_PROVIDERS: string[] = ['github.com'];
export const LICINIUS_SCANNER_RETRY_AMT: number = 3;
export const LICINIUS_SCANNER_RETRY_DELAY_SEC: number = 4.25;
// https://discuss.python.org/t/pre-pep-user-agent-schema-for-http-requests-against-remote-package-indices/104006
export const LICINUS_SCANNER_PYTHON_UA: string =
	'licinius-scanner/1.0.0 (testnow720@hotmail.com, https://github.com/danameisnothing/licinius)';
// too much rarely-used licenses on the complete SPDX list, we hard-code a few of them
// https://spdx.org/licenses/
export const LICINIUS_SCANNER_GENERIC_SUPPORTED_LICENSES = [
	{
		id: '0BSD',
		fullName: 'BSD Zero Clause License'
	},
	{
		id: 'AGPL-3.0-only',
		fullName: 'GNU Affero General Public License v3.0 only'
	},
	{
		id: 'AGPL-3.0-or-later',
		fullName: 'GNU Affero General Public License v3.0 or later'
	},
    {
        id: 'Apache-2.0',
        fullName: 'Apache License 2.0'
    }
];
