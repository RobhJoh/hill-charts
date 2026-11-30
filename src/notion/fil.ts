import { readFile } from "node:fs/promises";
import type { NotionKälla } from "../core/notion.js";
import { createTextNotion } from "./text.js";

/**
 * A Notion source that reads a local JSON file shaped like the Notion
 * databases (see text.ts), for development without a Notion token.
 */
export function createFileNotion(path: string): NotionKälla {
  return createTextNotion(() => readFile(path, "utf8"), path);
}
