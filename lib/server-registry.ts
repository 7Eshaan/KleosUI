import fs from "node:fs";
import path from "node:path";
import {
  CATALOG,
  type CatalogEntry,
  type ComponentMeta,
  type ComponentPropDoc,
  type ComponentSlug,
} from "./catalog";

const ROOT_DIR = process.cwd();
const GENERATED_META_PATH = path.join(ROOT_DIR, ".generated", "registry-meta.json");

export interface ServerComponentData {
  entry: CatalogEntry;
  source: string | null;
  meta: ComponentMeta;
}

interface GeneratedMetaFile {
  version: number;
  components?: Partial<
    Record<
      ComponentSlug,
      {
        meta?: Partial<ComponentMeta>;
      }
    >
  >;
}

let cachedMtimeMs: number | null = null;
let cachedMetaFile: GeneratedMetaFile | null = null;

function readTextIfExists(filePath: string): string | null {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return null;
  }
}

function readGeneratedMetaFile(): GeneratedMetaFile | null {
  try {
    const stat = fs.statSync(GENERATED_META_PATH);
    if (cachedMetaFile !== null && cachedMtimeMs === stat.mtimeMs) {
      return cachedMetaFile;
    }
    const raw = fs.readFileSync(GENERATED_META_PATH, "utf8");
    const parsed = JSON.parse(raw) as GeneratedMetaFile;
    cachedMtimeMs = stat.mtimeMs;
    cachedMetaFile = parsed;
    return parsed;
  } catch {
    cachedMtimeMs = null;
    cachedMetaFile = null;
    return null;
  }
}

function sanitizeProps(props: unknown): ComponentPropDoc[] {
  if (!Array.isArray(props)) return [];
  const out: ComponentPropDoc[] = [];
  for (const item of props) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const p = item as Record<string, unknown>;
    if (typeof p.name !== "string" || p.name.length === 0) continue;
    out.push({
      name: p.name,
      type: typeof p.type === "string" ? p.type : "unknown",
      ...(typeof p.default === "string" ? { default: p.default } : {}),
      description: typeof p.description === "string" ? p.description : "",
    });
  }
  return out;
}

export function getComponentSource(slug: ComponentSlug): string | null {
  const filePath = path.join(ROOT_DIR, "components", "kleos", `${slug}.tsx`);
  return readTextIfExists(filePath);
}

export function getComponentMeta(entry: CatalogEntry): ComponentMeta {
  const generated = readGeneratedMetaFile();
  const stored = generated?.components?.[entry.slug]?.meta;

  if (!stored) {
    return {
      description: entry.fallbackDescription,
      dependencies: [],
      usage: "",
      props: [],
    };
  }

  return {
    description:
      typeof stored.description === "string" && stored.description.length > 0
        ? stored.description
        : entry.fallbackDescription,
    dependencies: Array.isArray(stored.dependencies)
      ? stored.dependencies.filter((d): d is string => typeof d === "string")
      : [],
    usage: typeof stored.usage === "string" ? stored.usage : "",
    props: sanitizeProps(stored.props),
  };
}

export function getServerComponentData(slug: ComponentSlug): ServerComponentData {
  const entry = CATALOG.find((c) => c.slug === slug);
  if (!entry) {
    throw new Error(`Unknown component slug: ${slug}`);
  }
  return {
    entry,
    source: getComponentSource(slug),
    meta: getComponentMeta(entry),
  };
}

export function getAllServerComponents(): ServerComponentData[] {
  return CATALOG.map((entry) => ({
    entry,
    source: getComponentSource(entry.slug),
    meta: getComponentMeta(entry),
  }));
}
