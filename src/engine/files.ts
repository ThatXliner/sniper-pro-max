/** A short hash of every file in public/, filled in by the build. */
declare const __FILES__: Record<string, string> | undefined;
/** The address of a public file. It changes when the file does, so no cache can hand out an old one. */
export const at = (path: string) => { const v = typeof __FILES__ === "undefined" ? "" : __FILES__[path]; return v ? `${path}?v=${v}` : path; };
/** How many bytes every file in public/ takes, filled in by the build; absent while developing. */
declare const __SIZES__: Record<string, number> | undefined;
/** What a loading item weighs on the boot bar: its file's bytes, a guess for anything the build didn't list, or 1 when there are no sizes at all (so it counts files). */
export const weight = (url: string) => typeof __SIZES__ === "undefined" ? 1 : __SIZES__[url.replace(/^https?:\/\/[^/]+/, "").split("?")[0]!] ?? 30_000;
/** Whether weights are bytes. */
export const inBytes = typeof __SIZES__ !== "undefined";
/** Where the boot bar hears how many bytes of a file have arrived so far. */
export const stream: { on?: (url: string, loaded: number) => void } = {};
/** An onProgress for a loader, so a big file moves the bar while it downloads and not only when it ends. */
export const streaming = (url: string) => (e: { loaded: number }) => stream.on?.(url, e.loaded);
