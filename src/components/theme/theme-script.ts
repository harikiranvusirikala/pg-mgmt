// Day, Night, or follow the device. A plain module (no "use client"): the root layout, a server
// component, puts this script in <head>, so it runs before the first paint and a page never flashes
// the wrong theme. A saved "light" or "dark" wins; with nothing saved, the device's setting.
export const THEME_KEY = "pg-manager-theme";

export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.classList.toggle("dark",t==="dark")}catch(e){}})()`;
