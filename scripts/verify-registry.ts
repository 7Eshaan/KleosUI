import fs from "node:fs";
import path from "node:path";
import { CATALOG, type ComponentSlug } from "../lib/catalog";
import {
  DEFAULT_PRODUCTION_URL,
  REGISTRY_ITEM_SCHEMA_URL,
  REGISTRY_SCHEMA_URL,
  extractExternalPackages,
  findLocalImports,
  getSiteUrl,
  loadExampleMeta,
  sha256,
  type GeneratedRegistryMeta,
  type RegistryItem,
  type RegistryManifest,
} from "./generate-registry";

export interface VerifyOptions {
  rootDir?: string;
  siteUrl?: string;
  ci?: boolean;
  silent?: boolean;
}

export interface VerifyResult {
  ok: boolean;
  ci: boolean;
  checkedSources: number;
  checkedExamples: number;
  errors: string[];
  warnings: string[];
}

function readJson<T>(filePath: string, errors: string[], label: string): T | null {
  if (!fs.existsSync(filePath)) {
    errors.push(`Missing required generated artifact: ${label}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    errors.push(`Invalid JSON in ${label}: ${reason}`);
    return null;
  }
}

function arraysEqual(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export async function verifyRegistry(
  options: VerifyOptions = {},
): Promise<VerifyResult> {
  const rootDir = options.rootDir ?? process.cwd();
  const siteUrl = getSiteUrl(options.siteUrl);
  const ci =
    options.ci ??
    (process.env.CI === "true" || process.env.CI === "1");
  const silent = options.silent ?? false;

  const errors: string[] = [];
  const warnings: string[] = [];

  const pkgPath = path.join(rootDir, "package.json");
  const pkgJson = readJson<{ dependencies?: Record<string, string> }>(
    pkgPath,
    errors,
    "package.json",
  );
  const installedDeps = new Set(Object.keys(pkgJson?.dependencies ?? {}));

  const generatedMetaPath = path.join(rootDir, ".generated", "registry-meta.json");
  const manifestPath = path.join(rootDir, "public", "registry.json");
  const llmsPath = path.join(rootDir, "public", "llms.txt");
  const publicSourceDir = path.join(rootDir, "public", "source");
  const publicRDir = path.join(rootDir, "public", "r");

  const generatedMeta = readJson<GeneratedRegistryMeta>(
    generatedMetaPath,
    errors,
    ".generated/registry-meta.json",
  );
  const manifest = readJson<RegistryManifest>(
    manifestPath,
    errors,
    "public/registry.json",
  );

  if (manifest) {
    if (manifest.$schema !== REGISTRY_SCHEMA_URL) {
      errors.push(
        `public/registry.json $schema expected "${REGISTRY_SCHEMA_URL}", got "${String(manifest.$schema)}"`,
      );
    }
    if (manifest.name !== "kleosui") {
      errors.push(`public/registry.json name expected "kleosui", got "${String(manifest.name)}"`);
    }
    if (manifest.homepage !== siteUrl) {
      errors.push(
        `public/registry.json homepage expected "${siteUrl}", got "${String(manifest.homepage)}"`,
      );
    }
  }

  let llmsTxt: string | null = null;
  if (!fs.existsSync(llmsPath)) {
    errors.push("Missing required generated artifact: public/llms.txt");
  } else {
    llmsTxt = fs.readFileSync(llmsPath, "utf8");
    if (!llmsTxt.includes(siteUrl)) {
      errors.push(`public/llms.txt does not contain production URL "${siteUrl}"`);
    }
    if (!llmsTxt.includes(`${siteUrl}/registry.json`)) {
      errors.push(`public/llms.txt missing absolute link to ${siteUrl}/registry.json`);
    }
    if (!llmsTxt.includes(`${siteUrl}/docs`)) {
      errors.push(`public/llms.txt missing absolute link to ${siteUrl}/docs`);
    }
    if (llmsTxt.includes("<origin>")) {
      errors.push('public/llms.txt still contains unreplaced "<origin>" placeholder');
    }
  }

  const catalogSlugs = new Set<string>(CATALOG.map((c) => c.slug));
  const presentSourceSlugs = new Set<ComponentSlug>();
  let checkedSources = 0;
  let checkedExamples = 0;

  const manifestBySlug = new Map(
    (manifest?.items ?? []).map((item) => [item.name, item]),
  );

  // Check for stale entries in generated metadata and manifest
  if (generatedMeta?.components) {
    for (const slug of Object.keys(generatedMeta.components)) {
      if (!catalogSlugs.has(slug)) {
        errors.push(`Stale slug "${slug}" in .generated/registry-meta.json`);
      }
    }
  }

  if (manifest?.items) {
    for (const item of manifest.items) {
      if (!catalogSlugs.has(item.name)) {
        errors.push(`Stale item "${item.name}" in public/registry.json`);
      }
    }
  }

  for (const entry of CATALOG) {
    const compPath = path.join(rootDir, "components", "kleos", `${entry.slug}.tsx`);
    const examplePath = path.join(rootDir, "examples", `${entry.slug}.tsx`);
    const hasSource = fs.existsSync(compPath);
    const hasExample = fs.existsSync(examplePath);

    const record = generatedMeta?.components?.[entry.slug];
    if (generatedMeta && !record) {
      errors.push(`Missing "${entry.slug}" record in .generated/registry-meta.json`);
    }

    let source: string | null = null;
    let inferredDeps: string[] = [];

    if (!hasSource) {
      const msg = `Missing component source: components/kleos/${entry.slug}.tsx`;
      if (ci) errors.push(msg);
      else warnings.push(msg);
    } else {
      checkedSources += 1;
      presentSourceSlugs.add(entry.slug);
      source = fs.readFileSync(compPath, "utf8");
      inferredDeps = extractExternalPackages(source);

      const localImports = findLocalImports(source);
      if (localImports.length > 0) {
        errors.push(
          `components/kleos/${entry.slug}.tsx has non-standalone local import(s): ${localImports.join(", ")}`,
        );
      }

      for (const dep of inferredDeps) {
        if (!installedDeps.has(dep)) {
          errors.push(
            `components/kleos/${entry.slug}.tsx imports "${dep}" which is not listed in package.json dependencies`,
          );
        }
      }

      if (record) {
        const expectedHash = sha256(source);
        if (record.sourceSha256 !== expectedHash) {
          errors.push(
            `.generated/registry-meta.json is out of sync with components/kleos/${entry.slug}.tsx (re-run npm run generate)`,
          );
        }
      }

      // Check public/source/{slug}.tsx
      const publicSourcePath = path.join(publicSourceDir, `${entry.slug}.tsx`);
      if (!fs.existsSync(publicSourcePath)) {
        errors.push(`Missing generated raw source: public/source/${entry.slug}.tsx`);
      } else {
        const publicSource = fs.readFileSync(publicSourcePath, "utf8");
        if (publicSource !== source) {
          errors.push(
            `public/source/${entry.slug}.tsx does not match components/kleos/${entry.slug}.tsx`,
          );
        }
      }

      // Check public/r/{slug}.json
      const publicRPath = path.join(publicRDir, `${entry.slug}.json`);
      const regItem = readJson<RegistryItem>(
        publicRPath,
        errors,
        `public/r/${entry.slug}.json`,
      );
      if (regItem) {
        if (regItem.$schema !== REGISTRY_ITEM_SCHEMA_URL) {
          errors.push(
            `public/r/${entry.slug}.json $schema expected "${REGISTRY_ITEM_SCHEMA_URL}"`,
          );
        }
        if (regItem.name !== entry.slug) {
          errors.push(
            `public/r/${entry.slug}.json name expected "${entry.slug}", got "${String(regItem.name)}"`,
          );
        }
        if (regItem.type !== "registry:ui") {
          errors.push(`public/r/${entry.slug}.json type expected "registry:ui"`);
        }

        const fileEntry = regItem.files?.[0];
        if (!fileEntry) {
          errors.push(`public/r/${entry.slug}.json missing files[0]`);
        } else {
          const expectedPath = `components/kleos/${entry.slug}.tsx`;
          const expectedTarget = `@components/kleos/${entry.slug}.tsx`;
          if (fileEntry.path !== expectedPath) {
            errors.push(
              `public/r/${entry.slug}.json files[0].path expected "${expectedPath}", got "${String(fileEntry.path)}"`,
            );
          }
          if (fileEntry.target !== expectedTarget) {
            errors.push(
              `public/r/${entry.slug}.json files[0].target expected "${expectedTarget}", got "${String(fileEntry.target)}"`,
            );
          }
          if (fileEntry.content !== source) {
            errors.push(
              `public/r/${entry.slug}.json files[0].content does not match components/kleos/${entry.slug}.tsx`,
            );
          }
        }

        const itemDeps = Array.isArray(regItem.dependencies)
          ? regItem.dependencies
          : [];
        for (const dep of inferredDeps) {
          if (!itemDeps.includes(dep)) {
            errors.push(
              `public/r/${entry.slug}.json dependencies missing imported package "${dep}"`,
            );
          }
        }
        for (const dep of itemDeps) {
          if (!installedDeps.has(dep)) {
            errors.push(
              `public/r/${entry.slug}.json lists dependency "${dep}" not found in package.json dependencies`,
            );
          }
        }

        if (record && !arraysEqual(itemDeps, record.meta.dependencies)) {
          errors.push(
            `public/r/${entry.slug}.json dependencies differ from .generated/registry-meta.json`,
          );
        }
      }

      // Check manifest entry
      const manifestItem = manifestBySlug.get(entry.slug);
      if (!manifestItem) {
        errors.push(`public/registry.json missing item "${entry.slug}"`);
      } else {
        const expectedPath = `components/kleos/${entry.slug}.tsx`;
        const expectedTarget = `@components/kleos/${entry.slug}.tsx`;
        const fileEntry = manifestItem.files?.[0];
        if (
          !fileEntry ||
          fileEntry.path !== expectedPath ||
          fileEntry.target !== expectedTarget
        ) {
          errors.push(
            `public/registry.json item "${entry.slug}" must use path "${expectedPath}" and target "${expectedTarget}"`,
          );
        }
        for (const dep of inferredDeps) {
          if (!manifestItem.dependencies.includes(dep)) {
            errors.push(
              `public/registry.json item "${entry.slug}" missing imported dependency "${dep}"`,
            );
          }
        }
      }
    }

    // Check example & live meta consistency
    if (!hasExample) {
      const msg = `Missing example file: examples/${entry.slug}.tsx`;
      if (ci) errors.push(msg);
      else warnings.push(msg);
    } else {
      checkedExamples += 1;
      try {
        const loaded = await loadExampleMeta(examplePath, entry);
        if (!loaded.hasMeta) {
          errors.push(`examples/${entry.slug}.tsx does not export named const meta`);
        }
        for (const issue of loaded.issues) {
          if (ci) errors.push(issue);
          else warnings.push(issue);
        }

        // Check declared meta.dependencies vs inferred runtime imports
        if (hasSource) {
          const missingFromDeclared = inferredDeps.filter(
            (dep) => !loaded.meta.dependencies.includes(dep),
          );
          if (missingFromDeclared.length > 0) {
            warnings.push(
              `examples/${entry.slug}.tsx meta.dependencies omits imported package(s): ${missingFromDeclared.join(", ")} (auto-merged into generated registry)`,
            );
          }
        }

        if (record) {
          const expectedDeps = Array.from(
            new Set([...loaded.meta.dependencies, ...inferredDeps]),
          ).sort();
          if (record.meta.description !== loaded.meta.description) {
            errors.push(
              `.generated/registry-meta.json description for "${entry.slug}" is stale (re-run npm run generate)`,
            );
          }
          if (record.meta.usage !== loaded.meta.usage) {
            errors.push(
              `.generated/registry-meta.json usage for "${entry.slug}" is stale (re-run npm run generate)`,
            );
          }
          if (!arraysEqual(record.meta.dependencies, expectedDeps)) {
            errors.push(
              `.generated/registry-meta.json dependencies for "${entry.slug}" are stale (re-run npm run generate)`,
            );
          }
          if (
            JSON.stringify(record.meta.props) !== JSON.stringify(loaded.meta.props)
          ) {
            errors.push(
              `.generated/registry-meta.json props for "${entry.slug}" are stale (re-run npm run generate)`,
            );
          }
        }
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        const msg = `Failed to import examples/${entry.slug}.tsx during verification: ${reason}`;
        if (ci) errors.push(msg);
        else warnings.push(msg);
      }
    }

    // Check llms.txt references
    if (llmsTxt !== null) {
      const expectedLinks = [
        `${siteUrl}/components/${entry.slug}`,
        `${siteUrl}/r/${entry.slug}.json`,
        `${siteUrl}/source/${entry.slug}.tsx`,
      ];
      for (const link of expectedLinks) {
        if (!llmsTxt.includes(link)) {
          errors.push(`public/llms.txt missing absolute link "${link}"`);
        }
      }
    }
  }

  // Check for stale files on disk in public/source and public/r
  if (fs.existsSync(publicSourceDir)) {
    for (const file of fs.readdirSync(publicSourceDir)) {
      const slug = file.endsWith(".tsx") ? file.slice(0, -4) : null;
      if (!slug || !presentSourceSlugs.has(slug as ComponentSlug)) {
        errors.push(`Stale artifact in public/source/: ${file}`);
      }
    }
  }

  if (fs.existsSync(publicRDir)) {
    for (const file of fs.readdirSync(publicRDir)) {
      const slug = file.endsWith(".json") ? file.slice(0, -5) : null;
      if (!slug || !presentSourceSlugs.has(slug as ComponentSlug)) {
        errors.push(`Stale artifact in public/r/: ${file}`);
      }
    }
  }

  // Also ensure manifest does not list items without a source file
  if (manifest?.items) {
    for (const item of manifest.items) {
      if (!presentSourceSlugs.has(item.name)) {
        errors.push(
          `public/registry.json lists "${item.name}" without a backing components/kleos/${item.name}.tsx`,
        );
      }
    }
  }

  const ok = errors.length === 0;

  if (!silent) {
    const modeLabel = ci ? "CI" : "local";
    if (ok) {
      console.log(
        `[kleosui] Registry verification passed (${modeLabel} mode: ${checkedSources}/${CATALOG.length} sources, ${checkedExamples}/${CATALOG.length} examples, ${warnings.length} warning(s)).`,
      );
    } else {
      console.error(
        `[kleosui] Registry verification FAILED (${modeLabel} mode: ${errors.length} error(s), ${warnings.length} warning(s)):`,
      );
      for (const e of errors) {
        console.error(`  ERROR: ${e}`);
      }
    }
    if (warnings.length > 0) {
      for (const w of warnings) {
        console.warn(`  WARN:  ${w}`);
      }
    }
  }

  return {
    ok,
    ci,
    checkedSources,
    checkedExamples,
    errors,
    warnings,
  };
}

const isMain =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isMain) {
  const args = new Set(process.argv.slice(2));
  const ciFlag = args.has("--ci") || args.has("--strict") ? true : undefined;
  const siteUrl =
    process.env.KLEOS_SITE_URL ?? DEFAULT_PRODUCTION_URL;

  verifyRegistry({ ci: ciFlag, siteUrl })
    .then((result) => {
      if (!result.ok) {
        process.exitCode = 1;
      }
    })
    .catch((err) => {
      console.error("[kleosui] Registry verification crashed:", err);
      process.exitCode = 1;
    });
}
