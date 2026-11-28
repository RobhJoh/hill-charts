// Which page a path shows. Pure, so it can be tested without a browser; the
// router (router.svelte.ts) derives the current route from it.
import { idFrånSegment, ärUtanFunktionsområde } from "./links.js";

export type Route =
  | { sida: "start" }
  | { sida: "funktionsområde"; id: string }
  | { sida: "utan-funktionsområde" }
  | { sida: "projekt"; id: string }
  | { sida: "embed"; id: string }
  | { sida: "personer" }
  | { sida: "stilla" }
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
  if (ärUtanFunktionsområde(parts)) return { sida: "utan-funktionsområde" };
  if (parts.length === 1 && parts[0] === "mina") return { sida: "mina" };
  if (parts.length === 1 && parts[0] === "hjalp") return { sida: "hjälp" };
  // Inställningar: Personer (also its bare path) and the Stilla-gräns.
  if (parts[0] === "installningar" && (parts.length === 1 || (parts.length === 2 && parts[1] === "personer"))) {
    return { sida: "personer" };
  }
  if (parts.length === 2 && parts[0] === "installningar" && parts[1] === "stilla") return { sida: "stilla" };
  return { sida: "saknas" };
}
