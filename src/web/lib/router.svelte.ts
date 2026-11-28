// A small client router: the current route is derived from location.pathname,
// internal links are intercepted and pushed onto history. App starts it on
// mount (startaRouter).
import { tick } from "svelte";
import { ankareFrånHash, idFrånSegment, UTAN_FUNKTIONSOMRÅDE_HREF } from "./links.js";

export type Route =
  | { sida: "start" }
  | { sida: "funktionsområde"; id: string }
  | { sida: "utan-funktionsområde" }
  | { sida: "projekt"; id: string }
  | { sida: "embed"; id: string }
  | { sida: "personer" }
  | { sida: "person"; id: string }
  | { sida: "mina" }
  | { sida: "hjälp" }
  | { sida: "saknas" };

export function parse(pathname: string): Route {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return { sida: "start" };
  if (parts.length === 2 && parts[0] === "f") return { sida: "funktionsområde", id: idFrånSegment(parts[1]!) };
  if (parts.length === 2 && parts[0] === "p") return { sida: "projekt", id: idFrånSegment(parts[1]!) };
  if (parts.length === 3 && parts[0] === "p" && parts[2] === "embed") return { sida: "embed", id: idFrånSegment(parts[1]!) };
  if (parts.length === 2 && parts[0] === "person") return { sida: "person", id: idFrånSegment(parts[1]!) };
  if (parts.length === 1 && "/" + parts[0] === UTAN_FUNKTIONSOMRÅDE_HREF) return { sida: "utan-funktionsområde" };
  if (parts.length === 1 && parts[0] === "mina") return { sida: "mina" };
  if (parts.length === 1 && parts[0] === "hjalp") return { sida: "hjälp" };
  // Inställningar holds only Personer in v1.
  if (parts[0] === "installningar" && (parts.length === 1 || (parts.length === 2 && parts[1] === "personer"))) {
    return { sida: "personer" };
  }
  return { sida: "saknas" };
}

let pathname = $state(location.pathname);

export const router = {
  get route(): Route {
    return parse(pathname);
  },
  navigate(href: string, { replace = false } = {}) {
    const url = new URL(href, location.href);
    if (replace) history.replaceState(null, "", url);
    else history.pushState(null, "", url);
    pathname = url.pathname;
    if (url.hash) void rullaTill(url.hash);
    else window.scrollTo(0, 0);
  },
};

/**
 * Scroll to the element a URL's hash names, once the new route has rendered.
 * Every anchor sits on a page that renders without waiting for data (Hjälp),
 * so one flush is enough; when the element is missing the scroll stays put.
 */
async function rullaTill(hash: string) {
  const id = ankareFrånHash(hash);
  if (!id) return;
  await tick();
  document.getElementById(id)?.scrollIntoView();
}

/** Plain <a href="/..."> links navigate client-side. */
function klick(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const a = (event.target as Element | null)?.closest?.("a");
  if (!a || a.target || a.hasAttribute("download")) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  event.preventDefault();
  router.navigate(url.pathname + url.search + url.hash);
}

/**
 * Back and forward: follow the new path, and scroll to its hash as a link
 * would. Without a hash the browser restores the entry's own scroll position.
 */
function bakåtFramåt() {
  pathname = location.pathname;
  if (location.hash) void rullaTill(location.hash);
}

/**
 * Start the router once the app has mounted: listen for back/forward and
 * internal link clicks, and scroll to a direct load's hash (the browser's own
 * jump came before the app rendered). Returns the cleanup.
 */
export function startaRouter(): () => void {
  addEventListener("popstate", bakåtFramåt);
  addEventListener("click", klick);
  if (location.hash) void rullaTill(location.hash);
  return () => {
    removeEventListener("popstate", bakåtFramåt);
    removeEventListener("click", klick);
  };
}
