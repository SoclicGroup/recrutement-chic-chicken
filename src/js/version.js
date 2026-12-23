/* Numéro posé à la construction (build.mjs) */
/* global __VERSION__ */
export const VERSION = typeof __VERSION__ === "undefined" ? "dev" : __VERSION__;
