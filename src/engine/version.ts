import pkg from '../../package.json';

export type SemverBumpKind = 'patch' | 'minor' | 'major';

export interface RemoteVersionManifest {
  version: string;
  buildDate: string;
  notes?: string;
  commit?: string;
}

export const APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : pkg.version;

export const APP_BUILD_DATE: string =
  typeof __BUILD_DATE__ !== 'undefined' ? __BUILD_DATE__ : '';

export const APP_COMMIT: string =
  typeof __APP_COMMIT__ !== 'undefined' ? __APP_COMMIT__ : '';

export function bumpSemver(version: string, kind: SemverBumpKind): string {
  const clean = version.trim().split(/[-+]/)[0];
  const parts = clean.split('.').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n) || n < 0)) {
    throw new Error(`Invalid semver version: "${version}"`);
  }
  const [major, minor, patch] = parts;
  if (kind === 'major') return `${major + 1}.0.0`;
  if (kind === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

export function isVersionDifferent(
  current: string,
  remote?: string | null,
): boolean {
  if (!remote) return false;
  const r = remote.trim();
  const c = current.trim();
  return r.length > 0 && r !== c;
}

export function formatBuildDate(isoString: string): string {
  if (!isoString) return 'Dev session';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return isoString;
  }
}
