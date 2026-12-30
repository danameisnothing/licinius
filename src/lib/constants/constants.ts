// inspiration : https://github.com/open-webui/open-webui/blob/main/src/lib/constants.ts
export const LICINIUS_APP_NAME: string = 'Licinius';
// TODO: do something about this!
export const LICINIUS_SUPPORTED_PROVIDERS: string[] = ['github.com'];
export const LICINIUS_SCANNER_RETRY_AMT: number = 3;
export const LICINIUS_SCANNER_RETRY_DELAY_SEC: number = 4.25;
export const LICINIUS_ID_RETRIEVE_LENGTH: number = 12;
// https://discuss.python.org/t/pre-pep-user-agent-schema-for-http-requests-against-remote-package-indices/104006
export const LICINUS_SCANNER_PYTHON_UA: string =
	'licinius-scanner/1.0.0 (testnow720@hotmail.com, https://github.com/danameisnothing/licinius)';
// too much rarely-used licenses on the complete SPDX list, we hard-code a few of them
// https://spdx.org/licenses/
// `lowerIncompatible` marks licenses who are incompatible as a dependency
// keep in mind that this only governs that you're allowed to distribute source-code under a license, not distribute as a combined whole
// for example, when an MIT-licensed project depends on an LGPL-2.1-licensed project, they're allowed to keep the original project under the MIT license.
// however, when you ship compiled binaries, the binary needs to be licensed under the LGPL-2.1
export const LICINUS_SCANNER_GENERIC_INCOMPATIBLE_STRONG_COPYLEFT_STANDARD = [
    'AGPL-3.0-only',
	'AGPL-3.0-or-later',
];
export const LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD = LICINUS_SCANNER_GENERIC_INCOMPATIBLE_STRONG_COPYLEFT_STANDARD.concat(
    // EUPL has some clauses allowing MPL and EPL, so we don't put them here.
    'GPL-2.0-only',
	'GPL-2.0-or-later',
	'GPL-3.0-only',
	'GPL-3.0-or-later',
);
export const LICINUS_SCANNER_GENERIC_INCOMPATIBLE_PERMISSIVE_STANDARD = LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD.concat(
	'EPL-1.0',
	'EPL-2.0',
	'EUPL-1.0',
	'EUPL-1.1',
	'EUPL-1.2',
	'LGPL-2.0-only',
	'LGPL-2.0-or-later',
	'LGPL-2.1-only',
	'LGPL-2.1-or-later',
	'LGPL-3.0-only',
	'LGPL-3.0-or-later',
	'MPL-1.0',
	'MPL-1.1',
	'MPL-2.0',
);

export const LICINIUS_SCANNER_GENERIC_SUPPORTED_LICENSES = [
	{
		id: '0BSD',
		name: 'BSD Zero Clause License',
		lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_PERMISSIVE_STANDARD
	},
	{
		id: 'CC0-1.0',
		name: 'Creative Commons Zero v1.0 Universal',
		lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_PERMISSIVE_STANDARD
	},
	{
		id: 'AGPL-3.0-only',
		name: 'GNU Affero General Public License v3.0 only',
		lowerIncompatible: []
	},
	{
		id: 'AGPL-3.0-or-later',
		name: 'GNU Affero General Public License v3.0 or later',
        lowerIncompatible: []
	},
	{
		id: 'Apache-2.0',
		name: 'Apache License 2.0',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_PERMISSIVE_STANDARD
	},
	{
		id: 'BSD-2-Clause',
		name: 'BSD 2-Clause "Simplified" License',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_PERMISSIVE_STANDARD
	},
	{
		id: 'BSD-3-Clause',
		name: 'BSD 3-Clause "New" or "Revised" License',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_PERMISSIVE_STANDARD
	},
	{
		id: 'EPL-1.0',
		name: 'Eclipse Public License 1.0',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD
	},
	{
		id: 'EPL-2.0',
		name: 'Eclipse Public License 2.0',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD
	},
	{
		id: 'EUPL-1.0',
		name: 'European Union Public License 1.0',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD
	},
	{
		id: 'EUPL-1.1',
		name: 'European Union Public License 1.1',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD
	},
	{
		id: 'EUPL-1.2',
		name: 'European Union Public License 1.2',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD
	},
	{
		id: 'GPL-2.0-only',
		name: 'GNU General Public License v2.0 only',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_STRONG_COPYLEFT_STANDARD.concat([
            'Apache-2.0'
        ])
	},
	{
		id: 'GPL-2.0-or-later',
		name: 'GNU General Public License v2.0 or later',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_STRONG_COPYLEFT_STANDARD.concat([
            // STILL not compatible (unless you change to GPLv3)
            'Apache-2.0'
        ])
	},
	{
		id: 'GPL-3.0-only',
		name: 'GNU General Public License v3.0 only',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_STRONG_COPYLEFT_STANDARD
	},
	{
		id: 'GPL-3.0-or-later',
		name: 'GNU General Public License v3.0 or later',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_STRONG_COPYLEFT_STANDARD
	},
	{
		id: 'ISC',
		name: 'ISC License',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_PERMISSIVE_STANDARD
	},
	{
		id: 'LGPL-2.0-only',
		name: 'GNU Library General Public License v2.0 only',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD
	},
	{
		id: 'LGPL-2.0-or-later',
		name: 'GNU Library General Public License v2.0 or later',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD
	},
	{
		id: 'LGPL-2.1-only',
		name: 'GNU Lesser General Public License v2.1 only',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD
	},
	{
		id: 'LGPL-2.1-or-later',
		name: 'GNU Lesser General Public License v2.1 or later',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD
	},
	{
		id: 'LGPL-3.0-only',
		name: 'GNU Lesser General Public License v3.0 only',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD
	},
	{
		id: 'LGPL-3.0-or-later',
		name: 'GNU Lesser General Public License v3.0 or later',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD
	},
	{
		id: 'LGPL-3.0-or-later',
		name: 'GNU Lesser General Public License v3.0 or later',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD
	},
	{
		id: 'MIT',
		name: 'MIT License',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_PERMISSIVE_STANDARD
	},
	{
		id: 'MPL-1.0',
		name: 'Mozilla Public License 1.0',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD
	},
	{
		id: 'MPL-1.1',
		name: 'Mozilla Public License 1.0',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD
	},
	{
		id: 'MPL-2.0',
		name: 'Mozilla Public License 2.0',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_WEAK_COPYLEFT_STANDARD
	},
	{
		id: 'Unlicense',
		name: 'The Unlicense',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_PERMISSIVE_STANDARD
	},
	{
		id: 'WTFPL',
		name: 'Do What The F*ck You Want To Public License',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_PERMISSIVE_STANDARD
	},
	{
		id: 'Zlib',
		name: 'zlib License',
        lowerIncompatible: LICINUS_SCANNER_GENERIC_INCOMPATIBLE_PERMISSIVE_STANDARD
	}
];
