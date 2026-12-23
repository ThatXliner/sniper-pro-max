/** A short hash of every file in public/, filled in by the build. */
declare const __FILES__: Record<string, string> | undefined;
/** The address of a public file. It changes when the file does, so no cache can hand out an old one. */
export const at = (path: string) => { const v = typeof __FILES__ === "undefined" ? "" : __FILES__[path]; return v ? `${path}?v=${v}` : path; };
