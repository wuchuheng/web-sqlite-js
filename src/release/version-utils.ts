import { DEFAULT_VERSION, VERSION_RE } from "./constants";

/** Parse a semver string into numeric parts. */
const parseVersion = (version: string): number[] => {
  const match = VERSION_RE.exec(version);
  if (!match) {
    throw new Error(`Invalid version format: ${version}`);
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
};

/** Compare the three numeric version components. */
export const compareVersions = (a: string, b: string): number => {
  if (a === b) return 0;
  const aParts = parseVersion(a);
  const bParts = parseVersion(b);
  for (let i = 0; i < aParts.length; i++) {
    if (aParts[i] !== bParts[i]) {
      return aParts[i] > bParts[i] ? 1 : -1;
    }
  }
  return 0;
};

/** Get the latest release version from sorted rows. */
export const getLatestReleaseVersion = (
  rows: { version: string }[],
): string => {
  if (rows.length === 0) return DEFAULT_VERSION;
  return rows[rows.length - 1].version;
};
