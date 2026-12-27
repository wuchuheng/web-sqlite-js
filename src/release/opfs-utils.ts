/** Copy a file handle's contents to a target file handle. */
export const copyFileHandle = async (
  source: FileSystemFileHandle,
  target: FileSystemFileHandle,
): Promise<void> => {
  const file = await source.getFile();
  const writable = await target.createWritable();
  await writable.write(await file.arrayBuffer());
  await writable.close();
};

export const versionFilename = (
  version: string,
  mode: "release" | "dev" = "release",
): string => (mode === "dev" ? `${version}.dev.sqlite3` : `${version}.sqlite3`);

/** Do not claim an existing directory belonging to another application or layout. */
export const openVersionsDirectory = async (name: string) => {
  const root = await navigator.storage.getDirectory();
  const base = await root.getDirectoryHandle(name, { create: true });
  const entries = new Set<string>();
  for await (const entry of base.values()) entries.add(entry.name);
  if (entries.size === 0) {
    return base.getDirectoryHandle("versions", { create: true });
  }
  if (entries.has("versions")) {
    const versions = await base.getDirectoryHandle("versions");
    if (entries.has("metadata.sqlite3")) return versions;
    // An interrupted first open can leave just the empty versions directory.
    if (entries.size === 1) {
      const first = await versions.values()[Symbol.asyncIterator]().next();
      if (first.done) return versions;
    }
  }
  throw new Error(`OPFS directory '${name}' is already in use or incomplete`);
};
