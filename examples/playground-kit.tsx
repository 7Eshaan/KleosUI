"use client";

import type { ReactNode } from "react";
import { ColorField } from "@/components/site/color-field";
import type { ComponentMeta, ComponentSlug } from "@/lib/catalog";

export function example(
  slug: ComponentSlug,
  props: object,
  options: { children?: string; wrap?: (element: string) => string } = {},
) {
  const name = slug
    .split("-")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join("");
  const asset = (key: string, value: unknown) =>
    key === "src" &&
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//")
      ? "https://kleosui.vercel.app" + value
      : value;
  const lines = Object.entries(props)
    .filter(([, v]) => v !== undefined)
    .map(([key, value]) => {
      const encoded = Array.isArray(value)
        ? "[\n" +
          value
            .map((item) => "        " + JSON.stringify(item, asset) + ",")
            .join("\n") +
          "\n      ]"
        : JSON.stringify(asset(key, value));
      return `      ${key}={${encoded}}`;
    });
  const element = `    <${name}
${lines.join("\n")}
    ${options.children ? `>\n${options.children}\n    </${name}>` : "/>"}`;
  return `"use client";

import { ${name} } from "@/components/kleos/${slug}";

export default function Example() {
  return (
${options.wrap ? options.wrap(element) : element}
  );
}`;
}

export function docs(
  description: string,
  usage: string,
  props: [string, string, string, string?][],
  dependencies: string[] = ["motion"],
): ComponentMeta {
  return {
    description,
    usage,
    dependencies,
    props: [
      ...props.map(([name, type, detail, value]) => ({
        name,
        type,
        description: detail,
        ...(value === undefined ? {} : { default: value }),
      })),
      {
        name: "className",
        type: "string",
        description: "Classes for the outer element.",
      },
    ],
  };
}

export function Stage({
  compact,
  children,
  controls,
  hint,
  width = 520,
  compactWidth = 320,
}: {
  compact: boolean;
  children: ReactNode;
  controls: ReactNode;
  hint: string;
  width?: number;
  compactWidth?: number;
}) {
  const content = (
    <div
      className="flex w-full min-w-0 flex-col items-center justify-center"
      style={{ maxWidth: compact ? compactWidth : width }}
    >
      {children}
    </div>
  );
  if (compact) return content;
  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-6">
      <div className="flex min-h-64 w-full flex-col items-center justify-center gap-5">
        {content}
        <p className="text-center text-[13px] text-ink-muted">{hint}</p>
      </div>
      <div data-customize="">
        <h3>Customize</h3>
        <div data-settings="">{controls}</div>
      </div>
    </div>
  );
}
export function Range({
  label,
  value,
  min = 0,
  max = 1,
  step = 0.01,
  formatted,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  formatted?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-400">
      <span className="flex justify-between gap-2">
        {label}
        <span className="font-mono text-ink-muted">{formatted ?? value}</span>
      </span>
      <input
        className="w-full"
        type="range"
        value={value}
        aria-valuetext={formatted}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(e.target.valueAsNumber)}
      />
    </label>
  );
}
export function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-400">
      {label}
      <input
        className="h-8 min-w-0 rounded-lg border border-ink/12 bg-white px-2 text-base text-ink sm:text-sm dark:bg-neutral-950/80"
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
export function Action({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="cursor-pointer rounded-lg border border-hairline bg-surface px-3 py-2.5 text-[13px] font-medium hover:bg-panel"
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export { ColorField };

type Setting =
  | [label: string, min: number, max: number, step: number, unit?: string]
  | [label: string, choices?: readonly string[]];
export function Settings<T extends object>({
  values,
  fields,
  change,
}: {
  values: T;
  fields: Partial<Record<keyof T, Setting>>;
  change: (v: T) => void;
}) {
  return (
    <>
      {Object.keys(fields).map((name) => {
        const key = name as keyof T,
          field = fields[key]!,
          label = field[0],
          value = values[key];
        function update(next: number | string | boolean) {
          change({ ...values, [key]: next });
        }
        if (field.length >= 4 && typeof value === "number")
          return (
            <Range
              key={name}
              label={label}
              min={Number(field[1])}
              max={field[2]}
              step={field[3]}
              value={value}
              formatted={value + (field[4] ?? "")}
              onChange={update}
            />
          );
        if (typeof value === "boolean")
          return (
            <label key={name}>
              {label}
              <input
                type="checkbox"
                role="switch"
                aria-checked={value}
                checked={value}
                onChange={(e) => update(e.target.checked)}
              />
            </label>
          );
        if (Array.isArray(field[1]))
          return (
            <label key={name}>
              {label}
              <select
                value={String(value)}
                onChange={(e) => update(e.target.value)}
              >
                {field[1].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          );
        return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? (
          <ColorField
            key={name}
            label={label}
            value={value}
            onChange={update}
          />
        ) : (
          <Field
            key={name}
            label={label}
            value={String(value)}
            onChange={update}
          />
        );
      })}
    </>
  );
}
