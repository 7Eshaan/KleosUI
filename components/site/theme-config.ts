export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "kleos-theme";

/**
 * Synchronous pre-paint script injected into <head> to resolve and apply
 * data-theme before the first paint, avoiding any light/dark flash.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k="${THEME_STORAGE_KEY}";var s=null;try{s=window.localStorage.getItem(k)}catch(e){}var t=s==="dark"||s==="light"?s:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.setAttribute("data-theme",t)}catch(e){}})();`;
