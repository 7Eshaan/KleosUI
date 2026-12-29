import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  CATALOG,
  type CatalogEntry,
  type ComponentMeta,
  type ComponentPropDoc,
  type ComponentSlug,
} from "../lib/catalog";

export const DEFAULT_PRODUCTION_URL = "https://kleosui.vercel.app";
export const REPO_URL = "https://github.com/7Eshaan/KleosUI";
export const AUTHOR = `7Eshaan <${REPO_URL}>`;
export const REGISTRY_SCHEMA_URL = "https://ui.shadcn.com/schema/registry.json";
export const REGISTRY_ITEM_SCHEMA_URL =
  "https://ui.shadcn.com/schema/registry-item.json";

export interface GeneratedComponentRecord {
  slug: ComponentSlug;
  name: string;
  family: CatalogEntry["family"];
  hasSource: boolean;
  hasExample: boolean;
  hasMeta: boolean;
  sourceSha256: string | null;
  declaredDependencies: string[];
  inferredDependencies: string[];
  meta: ComponentMeta;
}

export interface GeneratedRegistryMeta {
  version: 1;
  siteUrl: string;
  generatedAt: string;
  components: Record<ComponentSlug, GeneratedComponentRecord>;
}

export interface RegistryFileEntry {
  path: string;
  target: string;
  type: "registry:ui";
  content?: string;
}

export interface RegistryItem {
  $schema: string;
  name: ComponentSlug;
  type: "registry:ui";
  title: string;
  author: string;
  description: string;
  dependencies: string[];
  registryDependencies: string[];
  files: [RegistryFileEntry & { content: string }];
}

export interface RegistryManifestItem {
  name: ComponentSlug;
  type: "registry:ui";
  title: string;
  description: string;
  dependencies: string[];
  files: [Omit<RegistryFileEntry, "content">];
}

export interface RegistryManifest {
  $schema: string;
  name: string;
  homepage: string;
  items: RegistryManifestItem[];
}

export interface GenerateOptions {
  rootDir?: string;
  siteUrl?: string;
  strict?: boolean;
  silent?: boolean;
}

export interface GenerateResult {
  siteUrl: string;
  sourceCount: number;
  exampleCount: number;
  metaCount: number;
  prunedFiles: string[];
  warnings: string[];
  errors: string[];
}

const IMPLICIT_DEPENDENCIES = new Set(["react", "react-dom"]);

export function getSiteUrl(override?: string): string {
  const raw = override ?? process.env.KLEOS_SITE_URL ?? DEFAULT_PRODUCTION_URL;
  return raw.replace(/\/+$/, "");
}

export function sha256(content: string): string {
  return crypto.createHash("sha256").update(content, "utf8").digest("hex");
}

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:\\])\/\/.*$/gm, "$1");
}

export function toPackageName(specifier: string): string | null {
  if (
    !specifier ||
    specifier.startsWith(".") ||
    specifier.startsWith("/") ||
    specifier.startsWith("@/") ||
    specifier.startsWith("~/") ||
    specifier.startsWith("#") ||
    specifier.startsWith("node:")
  ) {
    return null;
  }

  const parts = specifier.split("/");
  const pkgName = specifier.startsWith("@")
    ? parts.length >= 2
      ? `${parts[0]}/${parts[1]}`
      : null
    : parts[0];

  if (!pkgName || IMPLICIT_DEPENDENCIES.has(pkgName)) {
    return null;
  }
  return pkgName;
}

/**
 * Extracts runtime npm dependencies imported by a standalone component source.
 * Ignores `import type`, `react`, `react-dom`, relative paths, and `node:` builtins.
 */
export function extractExternalPackages(source: string): string[] {
  const cleaned = stripComments(source);
  const found = new Set<string>();

  const importExportFromRegex =
    /(?:^|[\n;])\s*(?:import|export)\s+(?!type\b)[\s\S]*?\bfrom\s*["']([^"']+)["']/g;
  for (const match of cleaned.matchAll(importExportFromRegex)) {
    const pkg = toPackageName(match[1]);
    if (pkg) found.add(pkg);
  }

  const sideEffectImportRegex =
    /(?:^|[\n;])\s*import\s*["']([^"']+)["']/g;
  for (const match of cleaned.matchAll(sideEffectImportRegex)) {
    const pkg = toPackageName(match[1]);
    if (pkg) found.add(pkg);
  }

  return Array.from(found).sort();
}

/**
 * Finds local or path-alias runtime imports that would break standalone installation.
 */
export function findLocalImports(source: string): string[] {
  const cleaned = stripComments(source);
  const local: string[] = [];

  const importFromRegex =
    /(?:^|[\n;])\s*(?:import|export)\s+(?!type\b)[\s\S]*?\bfrom\s*["']([^"']+)["']/g;
  for (const match of cleaned.matchAll(importFromRegex)) {
    const spec = match[1];
    if (spec.startsWith(".") || spec.startsWith("@/") || spec.startsWith("~/")) {
      local.push(spec);
    }
  }

  return local;
}

export function normalizeExampleMeta(
  raw: unknown,
  entry: CatalogEntry,
): {
  meta: ComponentMeta;
  valid: boolean;
  issues: string[];
} {
  const issues: string[] = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      meta: {
        description: entry.fallbackDescription,
        dependencies: [],
        usage: "",
        props: [],
      },
      valid: false,
      issues: [`Missing or invalid named export "meta" in examples/${entry.slug}.tsx`],
    };
  }

  const record = raw as Record<string, unknown>;

  const description =
    typeof record.description === "string" && record.description.trim().length > 0
      ? record.description.trim()
      : entry.fallbackDescription;
  if (typeof record.description !== "string" || record.description.trim().length === 0) {
    issues.push(`meta.description is missing or empty in examples/${entry.slug}.tsx`);
  }

  const dependencies: string[] = [];
  if (Array.isArray(record.dependencies)) {
    for (const dep of record.dependencies) {
      if (typeof dep === "string" && dep.trim().length > 0) {
        dependencies.push(dep.trim());
      } else {
        issues.push(`Invalid dependency entry in examples/${entry.slug}.tsx`);
      }
    }
  } else {
    issues.push(`meta.dependencies must be an array in examples/${entry.slug}.tsx`);
  }

  const usage = typeof record.usage === "string" ? record.usage.trim() : "";
  if (usage.length === 0) {
    issues.push(`meta.usage is missing or empty in examples/${entry.slug}.tsx`);
  }

  const props: ComponentPropDoc[] = [];
  if (Array.isArray(record.props)) {
    for (const item of record.props) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        issues.push(`Invalid prop doc entry in examples/${entry.slug}.tsx`);
        continue;
      }
      const p = item as Record<string, unknown>;
      const name = typeof p.name === "string" ? p.name.trim() : "";
      const type = typeof p.type === "string" ? p.type.trim() : "";
      const propDesc = typeof p.description === "string" ? p.description.trim() : "";
      const defaultVal =
        typeof p.default === "string" && p.default.trim().length > 0
          ? p.default.trim()
          : undefined;

      if (!name || !type) {
        issues.push(
          `Prop doc missing name or type in examples/${entry.slug}.tsx`,
        );
        continue;
      }
      props.push({
        name,
        type,
        ...(defaultVal !== undefined ? { default: defaultVal } : {}),
        description: propDesc,
      });
    }
  } else {
    issues.push(`meta.props must be an array in examples/${entry.slug}.tsx`);
  }

  return {
    meta: {
      description,
      dependencies: Array.from(new Set(dependencies)).sort(),
      usage,
      props,
    },
    valid: issues.length === 0,
    issues,
  };
}

export async function loadExampleMeta(
  examplePath: string,
  entry: CatalogEntry,
): Promise<{
  meta: ComponentMeta;
  hasMeta: boolean;
  issues: string[];
}> {
  const fileUrl = `${pathToFileURL(examplePath).href}?t=${Date.now()}`;
  // Metadata runs under tsx without a browser bundler. Ignore font CSS only
  // while evaluating demos, leaving their published imports intact.
  const previous = require.extensions[".css"];
  require.extensions[".css"] = () => {};
  let mod: Record<string, unknown>;
  try {
    mod = await import(fileUrl);
  } finally {
    if (previous) require.extensions[".css"] = previous;
    else delete require.extensions[".css"];
  }
  const normalized = normalizeExampleMeta(mod.meta, entry);
  return {
    meta: normalized.meta,
    hasMeta: mod.meta !== undefined && typeof mod.meta === "object" && mod.meta !== null,
    issues: normalized.issues,
  };
}

export function buildRegistryItem(
  entry: CatalogEntry,
  meta: ComponentMeta,
  source: string,
): RegistryItem {
  return {
    $schema: REGISTRY_ITEM_SCHEMA_URL,
    name: entry.slug,
    type: "registry:ui",
    title: entry.name,
    author: AUTHOR,
    description: meta.description,
    dependencies: [...meta.dependencies],
    registryDependencies: [],
    files: [
      {
        path: `components/kleos/${entry.slug}.tsx`,
        target: `@components/kleos/${entry.slug}.tsx`,
        type: "registry:ui",
        content: source,
      },
    ],
  };
}

export function buildManifestItem(
  entry: CatalogEntry,
  meta: ComponentMeta,
): RegistryManifestItem {
  return {
    name: entry.slug,
    type: "registry:ui",
    title: entry.name,
    description: meta.description,
    dependencies: [...meta.dependencies],
    files: [
      {
        path: `components/kleos/${entry.slug}.tsx`,
        target: `@components/kleos/${entry.slug}.tsx`,
        type: "registry:ui",
      },
    ],
  };
}

export function buildLlmsTxt(
  records: readonly GeneratedComponentRecord[],
  siteUrl: string,
): string {
  const lines: string[] = [
    "# KleosUI",
    "",
    "> Free, open-source React components with finely tuned motion. MIT licensed by 7Eshaan.",
    "",
    "KleosUI components are standalone TypeScript/TSX files built for React 19, Tailwind CSS v4, and `motion` (`motion/react`). Copy any file directly into your project or install via the shadcn-compatible registry.",
    "",
    "## Quick Links",
    "",
    `- [Home](${siteUrl}): Interactive component gallery and live previews`,
    `- [Documentation](${siteUrl}/docs): Quick start, Tailwind CSS v4 setup, shadcn registry, and agent usage`,
    `- [Registry Manifest](${siteUrl}/registry.json): Machine-readable shadcn-compatible registry index`,
    `- [Agent Index](${siteUrl}/llms.txt): This document`,
    `- [GitHub Repository](${REPO_URL}): Source code and MIT license`,
    "",
    "## Installing Components",
    "",
    "Install any component using the shadcn CLI:",
    "",
    "```bash",
    `npx shadcn@latest add ${siteUrl}/r/{slug}.json`,
    "```",
    "",
    `Or fetch a component's raw standalone TSX directly from \`${siteUrl}/source/{slug}.tsx\`, save it to \`components/kleos/{slug}.tsx\`, and install its listed npm dependencies.`,
    "",
    "## Components",
    "",
  ];

  for (const record of records) {
    const deps =
      record.meta.dependencies.length > 0
        ? record.meta.dependencies.map((d) => `\`${d}\``).join(", ")
        : "None (React only)";

    lines.push(
      `### ${record.name} (\`${record.slug}\`)`,
      "",
      `- Family: ${record.family}`,
      `- Description: ${record.meta.description}`,
      `- Dependencies: ${deps}`,
      `- Docs: ${siteUrl}/components/${record.slug}`,
      `- Registry item: ${siteUrl}/r/${record.slug}.json`,
      `- Raw source: ${siteUrl}/source/${record.slug}.tsx`,
      `- Install: \`npx shadcn@latest add ${siteUrl}/r/${record.slug}.json\``,
    );

    if (record.meta.usage.trim().length > 0) {
      lines.push("", "```tsx", record.meta.usage.trim(), "```");
    }

    lines.push("");
  }

  lines.push("## License", "", "MIT License — Copyright (c) 2026 7Eshaan.", "");
  return lines.join("\n");
}

export function pruneStaleFiles(
  dirPath: string,
  expectedNames: ReadonlySet<string>,
): string[] {
  if (!fs.existsSync(dirPath)) return [];
  const removed: string[] = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (!expectedNames.has(entry.name)) {
      const target = path.join(dirPath, entry.name);
      fs.rmSync(target, { recursive: true, force: true });
      removed.push(target);
    }
  }
  return removed;
}

function readTextIfExists(filePath: string): string | null {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return null;
  }
}

export async function generateRegistry(
  options: GenerateOptions = {},
): Promise<GenerateResult> {
  const rootDir = options.rootDir ?? process.cwd();
  const siteUrl = getSiteUrl(options.siteUrl);
  const strict = options.strict ?? false;
  const silent = options.silent ?? false;

  const publicDir = path.join(rootDir, "public");
  const publicRDir = path.join(publicDir, "r");
  const publicSourceDir = path.join(publicDir, "source");
  const generatedDir = path.join(rootDir, ".generated");

  fs.mkdirSync(publicRDir, { recursive: true });
  fs.mkdirSync(publicSourceDir, { recursive: true });
  fs.mkdirSync(generatedDir, { recursive: true });

  const warnings: string[] = [];
  const errors: string[] = [];
  const manifestItems: RegistryManifestItem[] = [];
  const expectedSourceFiles = new Set<string>();
  const expectedRegistryFiles = new Set<string>();
  const componentRecords = {} as Record<ComponentSlug, GeneratedComponentRecord>;
  const orderedRecords: GeneratedComponentRecord[] = [];

  let sourceCount = 0;
  let exampleCount = 0;
  let metaCount = 0;

  for (const entry of CATALOG) {
    const compPath = path.join(rootDir, "components", "kleos", `${entry.slug}.tsx`);
    const examplePath = path.join(rootDir, "examples", `${entry.slug}.tsx`);

    const source = readTextIfExists(compPath);
    const hasSource = source !== null;
    const hasExample = fs.existsSync(examplePath);

    if (hasSource) {
      sourceCount += 1;
    } else {
      const msg = `Missing component source: components/kleos/${entry.slug}.tsx`;
      if (strict) errors.push(msg);
      else warnings.push(msg);
    }

    const inferredDependencies = source ? extractExternalPackages(source) : [];

    let hasMeta = false;
    let declaredDependencies: string[] = [];
    let meta: ComponentMeta = {
      description: entry.fallbackDescription,
      dependencies: inferredDependencies,
      usage: "",
      props: [],
    };

    if (hasExample) {
      exampleCount += 1;
      try {
        const loaded = await loadExampleMeta(examplePath, entry);
        hasMeta = loaded.hasMeta;
        if (loaded.hasMeta) metaCount += 1;
        declaredDependencies = [...loaded.meta.dependencies];

        const mergedDependencies = Array.from(
          new Set([...loaded.meta.dependencies, ...inferredDependencies]),
        ).sort();

        meta = {
          description: loaded.meta.description,
          dependencies: mergedDependencies,
          usage: loaded.meta.usage,
          props: loaded.meta.props,
        };

        for (const issue of loaded.issues) {
          if (strict) errors.push(issue);
          else warnings.push(issue);
        }
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        const msg = `Failed to import examples/${entry.slug}.tsx: ${reason}`;
        if (strict) errors.push(msg);
        else warnings.push(msg);
      }
    } else {
      const msg = `Missing example file: examples/${entry.slug}.tsx`;
      if (strict) errors.push(msg);
      else warnings.push(msg);
    }

    const record: GeneratedComponentRecord = {
      slug: entry.slug,
      name: entry.name,
      family: entry.family,
      hasSource,
      hasExample,
      hasMeta,
      sourceSha256: source !== null ? sha256(source) : null,
      declaredDependencies,
      inferredDependencies,
      meta,
    };

    componentRecords[entry.slug] = record;
    orderedRecords.push(record);

    if (source !== null) {
      const sourceFileName = `${entry.slug}.tsx`;
      const registryFileName = `${entry.slug}.json`;
      expectedSourceFiles.add(sourceFileName);
      expectedRegistryFiles.add(registryFileName);

      fs.writeFileSync(
        path.join(publicSourceDir, sourceFileName),
        source,
        "utf8",
      );

      const registryItem = buildRegistryItem(entry, meta, source);
      fs.writeFileSync(
        path.join(publicRDir, registryFileName),
        `${JSON.stringify(registryItem, null, 2)}\n`,
        "utf8",
      );

      manifestItems.push(buildManifestItem(entry, meta));
    }
  }

  // Prune any stale artifacts from previous runs
  const prunedFiles = [
    ...pruneStaleFiles(publicSourceDir, expectedSourceFiles),
    ...pruneStaleFiles(publicRDir, expectedRegistryFiles),
  ];

  // Write shadcn registry manifest
  const manifest: RegistryManifest = {
    $schema: REGISTRY_SCHEMA_URL,
    name: "kleosui",
    homepage: siteUrl,
    items: manifestItems,
  };
  fs.writeFileSync(
    path.join(publicDir, "registry.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );

  // Write agent-friendly llms.txt with absolute production links
  const llmsTxt = buildLlmsTxt(orderedRecords, siteUrl);
  fs.writeFileSync(path.join(publicDir, "llms.txt"), llmsTxt, "utf8");

  // Write server-side machine-readable metadata JSON
  const generatedMeta: GeneratedRegistryMeta = {
    version: 1,
    siteUrl,
    generatedAt: new Date().toISOString(),
    components: componentRecords,
  };
  fs.writeFileSync(
    path.join(generatedDir, "registry-meta.json"),
    `${JSON.stringify(generatedMeta, null, 2)}\n`,
    "utf8",
  );

  if (!silent) {
    console.log(
      `[kleosui] Generated registry artifacts (${sourceCount}/${CATALOG.length} sources, ${metaCount}/${CATALOG.length} examples with meta, ${prunedFiles.length} stale pruned).`,
    );
    if (warnings.length > 0) {
      console.warn(
        `[kleosui] Partial local generation (${warnings.length} notice${warnings.length === 1 ? "" : "s"}):`,
      );
      for (const w of warnings) {
        console.warn(`  - ${w}`);
      }
    }
    if (errors.length > 0) {
      console.error(
        `[kleosui] Strict generation failed with ${errors.length} error(s):`,
      );
      for (const e of errors) {
        console.error(`  - ${e}`);
      }
    }
  }

  return {
    siteUrl,
    sourceCount,
    exampleCount,
    metaCount,
    prunedFiles,
    warnings,
    errors,
  };
}

const isMain =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isMain) {
  const args = new Set(process.argv.slice(2));
  const strict = args.has("--strict") || args.has("--ci");
  generateRegistry({ strict })
    .then((result) => {
      if (result.errors.length > 0) {
        process.exitCode = 1;
      }
    })
    .catch((err) => {
      console.error("[kleosui] Registry generation failed:", err);
      process.exitCode = 1;
    });
}
