import { LICINIUS_SCANNER_GENERIC_SUPPORTED_LICENSES } from '#lib/constants/constants.ts';
import type { DependencyHierarchy } from '#lib/analyzers/register.ts';

export type LicenseTone = 'permissive' | 'copyleft' | 'unknown';

const COPYLEFT_PREFIXES = ['AGPL', 'GPL', 'LGPL', 'MPL', 'EPL', 'EUPL'];

export function licenseTone(license: string | null | undefined): LicenseTone {
	if (!license) return 'unknown';
	const upper = license.toUpperCase();
	if (COPYLEFT_PREFIXES.some((prefix) => upper.startsWith(prefix))) return 'copyleft';
	return 'permissive';
}

export function licenseBadgeClass(license: string | null | undefined): string {
	switch (licenseTone(license)) {
		case 'permissive':
			return 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300';
		case 'copyleft':
			return 'border-amber-400/25 bg-amber-400/10 text-amber-300';
		default:
			return 'border-zinc-500/30 bg-zinc-500/10 text-zinc-300';
	}
}

const normalizeId = (id: string) => id.trim().toLowerCase();

function findSupportedLicense(id: string) {
	return LICINIUS_SCANNER_GENERIC_SUPPORTED_LICENSES.find(
		(entry) => normalizeId(entry.id) === normalizeId(id)
	);
}

/**
 * Check if a dependency license is compatible with the license of its parent.
 * Returns true when compatible, false when incompatible, and null when either
 * license is missing or not in the supported list.
 */
export function isLicenseCompatible(
	parentLicense: string | null | undefined,
	childLicense: string | null | undefined
): boolean | null {
	if (!parentLicense || !childLicense) return null;

	const parent = findSupportedLicense(parentLicense);
	const child = findSupportedLicense(childLicense);
	if (!parent || !child) return null;

	const incompatible = parent.lowerIncompatible.some(
		(id) => normalizeId(id) === normalizeId(child.id)
	);
	return !incompatible;
}

/**
 * Walk a dependency tree and set `compatible` on every node, based on its
 * direct parent license. Returns all nodes found to be incompatible.
 */
export function annotateCompatibility(node: DependencyHierarchy): DependencyHierarchy[] {
	const incompatible: DependencyHierarchy[] = [];

	for (const child of node.dependency ?? []) {
		child.compatible = isLicenseCompatible(node.license, child.license);
		if (child.compatible === false) incompatible.push(child);
		incompatible.push(...annotateCompatibility(child));
	}

	return incompatible;
}
