import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { CATALOG } from "../lib/catalog";
import {
  DEFAULT_PRODUCTION_URL,
  buildLlmsTxt,
  buildRegistryItem,
  extractExternalPackages,
  findLocalImports,
  generateRegistry,
  normalizeExampleMeta,
  pruneStaleFiles,
} from "./generate-registry";
import { verifyRegistry } from "./verify-registry";

test("extractExternalPackages resolves npm packages and skips react/types/local", () => {
  const sample = `
    'use client';
    import React, { useState } from 'react';
    import type { MotionValue } from 'motion/react';
    import { motion, useReducedMotion } from 'motion/react';
    import * as Tabs from '@radix-ui/react-tabs';
    import { ChevronRight } from 'lucide-react';
    import 'side-effect-pkg/subpath';
    // import { fake } from 'commented-out-pkg';
    /* import { alsoFake } from 'block-comment-pkg'; */
    import { helper } from './local-helper';
    import { cn } from '@/lib/cn';
    import fs from 'node:fs';
  `;

  assert.deepEqual(extractExternalPackages(sample), [
    "@radix-ui/react-tabs",
    "lucide-react",
    "motion",
    "side-effect-pkg",
  ]);
  assert.deepEqual(findLocalImports(sample), ["./local-helper", "@/lib/cn"]);
});

test("buildRegistryItem adheres to shadcn registry-item schema with @components target", () => {
  const entry = CATALOG[0];
  const item = buildRegistryItem(
    entry,
    {
      description: "Test description",
      dependencies: ["motion"],
      usage: "<ImageAccordion items={[]} />",
      props: [],
    },
    "export function ImageAccordion() { return null; }\n",
  );

  assert.equal(item.$schema, "https://ui.shadcn.com/schema/registry-item.json");
  assert.equal(item.name, entry.slug);
  assert.equal(item.type, "registry:ui");
  assert.equal(item.files.length, 1);
  assert.equal(item.files[0].path, `components/kleos/${entry.slug}.tsx`);
  assert.equal(item.files[0].target, `@components/kleos/${entry.slug}.tsx`);
  assert.equal(item.files[0].type, "registry:ui");
  assert.deepEqual(item.dependencies, ["motion"]);
});

test("buildLlmsTxt includes absolute production URLs, dependencies, and usage snippets", () => {
  const entry = CATALOG[0];
  const output = buildLlmsTxt(
    [
      {
        slug: entry.slug,
        name: entry.name,
        family: entry.family,
        hasSource: true,
        hasExample: true,
        hasMeta: true,
        sourceSha256: "abc",
        declaredDependencies: ["motion"],
        inferredDependencies: ["motion"],
        meta: {
          description: "Fluid accordion component",
          dependencies: ["motion"],
          usage: `import { ImageAccordion } from '@/components/kleos/${entry.slug}';`,
          props: [],
        },
      },
    ],
    DEFAULT_PRODUCTION_URL,
  );

  assert.ok(output.includes(`${DEFAULT_PRODUCTION_URL}/registry.json`));
  assert.ok(output.includes(`${DEFAULT_PRODUCTION_URL}/components/${entry.slug}`));
  assert.ok(output.includes(`${DEFAULT_PRODUCTION_URL}/r/${entry.slug}.json`));
  assert.ok(output.includes(`${DEFAULT_PRODUCTION_URL}/source/${entry.slug}.tsx`));
  assert.ok(output.includes("`motion`"));
  assert.ok(output.includes("```tsx"));
  assert.ok(!output.includes("<origin>"));
});

test("normalizeExampleMeta validates fields and preserves prop docs", () => {
  const entry = CATALOG[1];
  const normalized = normalizeExampleMeta(
    {
      description: "  Custom toggle  ",
      dependencies: ["motion", "motion"],
      usage: "  <LiquidToggle />  ",
      props: [
        {
          name: "checked",
          type: "boolean",
          default: "false",
          description: "Controlled checked state.",
        },
      ],
    },
    entry,
  );

  assert.equal(normalized.valid, true);
  assert.equal(normalized.meta.description, "Custom toggle");
  assert.deepEqual(normalized.meta.dependencies, ["motion"]);
  assert.equal(normalized.meta.usage, "<LiquidToggle />");
  assert.equal(normalized.meta.props.length, 1);
  assert.equal(normalized.meta.props[0].default, "false");
});

test("pruneStaleFiles removes unexpected files and preserves expected ones", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kleos-prune-"));
  try {
    fs.writeFileSync(path.join(tmpDir, "keep.json"), "{}", "utf8");
    fs.writeFileSync(path.join(tmpDir, "stale.json"), "{}", "utf8");

    const removed = pruneStaleFiles(tmpDir, new Set(["keep.json"]));
    assert.equal(removed.length, 1);
    assert.equal(fs.existsSync(path.join(tmpDir, "keep.json")), true);
    assert.equal(fs.existsSync(path.join(tmpDir, "stale.json")), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("generateRegistry and verifyRegistry handle partial local generation, stale detection, and CI failure", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "kleos-reg-"));
  try {
    fs.mkdirSync(path.join(tmpRoot, "components", "kleos"), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, "examples"), { recursive: true });
    fs.writeFileSync(
      path.join(tmpRoot, "package.json"),
      JSON.stringify({ dependencies: { motion: "15.0.3" } }),
      "utf8",
    );

    const slug = CATALOG[0].slug;
    const compSource = `'use client';\nimport { motion } from 'motion/react';\nexport function Demo() { return null; }\n`;
    const exampleSource = `export const meta = {\n  description: 'Sample component',\n  dependencies: ['motion'],\n  usage: '<Demo />',\n  props: [{ name: 'open', type: 'boolean', description: 'Open state' }],\n};\nexport default function Example() { return null; }\n`;

    fs.writeFileSync(
      path.join(tmpRoot, "components", "kleos", `${slug}.tsx`),
      compSource,
      "utf8",
    );
    fs.writeFileSync(
      path.join(tmpRoot, "examples", `${slug}.tsx`),
      exampleSource,
      "utf8",
    );

    // Plant a stale artifact before generation
    fs.mkdirSync(path.join(tmpRoot, "public", "r"), { recursive: true });
    fs.writeFileSync(
      path.join(tmpRoot, "public", "r", "nonexistent.json"),
      "{}",
      "utf8",
    );

    const gen = await generateRegistry({ rootDir: tmpRoot, silent: true });
    assert.equal(gen.sourceCount, 1);
    assert.equal(gen.metaCount, 1);
    assert.equal(gen.prunedFiles.length, 1);
    assert.equal(
      fs.existsSync(path.join(tmpRoot, "public", "r", "nonexistent.json")),
      false,
    );

    // Local verify passes with partial catalog
    const localVerify = await verifyRegistry({
      rootDir: tmpRoot,
      ci: false,
      silent: true,
    });
    assert.equal(localVerify.ok, true, localVerify.errors.join("\n"));
    assert.ok(localVerify.warnings.length > 0);

    // CI verify fails clearly when catalog components are missing
    const ciVerify = await verifyRegistry({
      rootDir: tmpRoot,
      ci: true,
      silent: true,
    });
    assert.equal(ciVerify.ok, false);
    assert.ok(ciVerify.errors.some((e) => e.includes("Missing component source")));

    // Re-planting a stale file causes even local verify to fail
    fs.writeFileSync(
      path.join(tmpRoot, "public", "r", "stale.json"),
      "{}",
      "utf8",
    );
    const staleVerify = await verifyRegistry({
      rootDir: tmpRoot,
      ci: false,
      silent: true,
    });
    assert.equal(staleVerify.ok, false);
    assert.ok(staleVerify.errors.some((e) => e.includes("Stale artifact")));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
