declare const __BUILD__: { commit: string; at: string } | null | undefined;
/** The commit this page was built from and when it was made, or null in development. */
export const BUILD = typeof __BUILD__ === "undefined" ? null : __BUILD__;
/** "Build 58561869, 29 Dec 12:24", or "Development build". */
export const buildLabel = () => BUILD ? `Build ${BUILD.commit}, ${new Date(BUILD.at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "Development build";
