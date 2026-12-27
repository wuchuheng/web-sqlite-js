/** Resolve paths independently of the release manager under test. */
export async function versionDirectory(name: string) {
  const root = await navigator.storage.getDirectory();
  const directory = await root.getDirectoryHandle(name);
  return directory.getDirectoryHandle("versions");
}

export async function entryNames(directory: FileSystemDirectoryHandle) {
  const names: string[] = [];
  for await (const entry of directory.values()) names.push(entry.name);
  return names.sort();
}
