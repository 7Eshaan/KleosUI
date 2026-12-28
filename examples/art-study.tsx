"use client";
import { useState, type ReactNode } from "react";
import { ColorField } from "@/components/site/color-field";
import { usePlaygroundCode } from "@/lib/playground";
import type { ComponentMeta } from "@/lib/catalog";
import type { TunnelHeroProps } from "@/components/kleos/tunnel-hero";

const art = [
  "Portrait in cobalt",
  "Vermilion silk",
  "Offset circles",
  "Glass knot",
  "Poppy",
  "Brushed silver",
  "Tidal lines",
  "Orange silhouette",
  "Opal bubbles",
  "Monochrome portrait",
  "Blue stairs",
  "Glass bloom",
  "Checker vortex",
  "Jellyfish",
  "Paper sculpture",
  "Black ribbon",
].map((alt, i) => ({ alt, src: "/images/studies/" + (i + 1) + ".webp" }));
type Config = {
  name: string;
  slug: string;
  description: string;
  effect: "pitch" | "fold";
  speed: number;
  background: string;
};
type Props = TunnelHeroProps & { pitch?: number };
function defaults(config: Config) {
  return {
    images: art,
    speed: config.speed,
    spacing: 1,
    [config.effect]: 1,
    labels: true,
    ink: "#ffffff",
    background: config.background,
    ...(config.slug === "tunnel-hero"
      ? {
          title: "Design in",
          accent: "perspective.",
          eyebrow: "Kleos Studio",
          description:
            "An independent studio for identities, images and digital experiences.",
          primary: { label: "Browse work", href: "/#components" },
          secondary: { label: "Our process", href: "/docs" },
        }
      : {}),
  };
}
function snippet(config: Config, props: Props) {
  const { images, ...settings } = props;
  const items = images.map((image) => ({
    ...image,
    src: "https://kleosui.vercel.app" + image.src,
  }));
  return `import { ${config.name} } from '@/components/kleos/${config.slug}';

const images = [
${items.map((item) => "  " + JSON.stringify(item) + ",").join("\n")}
];

export default function Gallery() {
  return (
    <${config.name}
      images={images}
${Object.entries(settings)
  .map(([key, value]) => "      " + key + "={" + JSON.stringify(value) + "}")
  .join("\n")}
    />
  );
}`;
}
export function studyMeta(config: Config): ComponentMeta {
  const hero = config.slug === "tunnel-hero";
  return {
    description:
      config.description +
      (config.slug === "spiral-flux"
        ? " Scroll vertically or horizontally over the artwork."
        : " Drag, scroll horizontally or use the arrow keys.") +
      " Reduced motion disables automatic playback.",
    dependencies: [],
    usage: snippet(config, defaults(config)),
    props: [
      ...(config.slug === "spiral-flux"
        ? [
            {
              name: "followPageScroll",
              type: "boolean",
              default: "false",
              description:
                "Rotate with page scrolling instead of capturing wheel input over the gallery.",
            },
          ]
        : []),
      {
        name: "images",
        type: "readonly { src: string; alt: string }[]",
        description:
          "Supply your own images and descriptions. The example uses original KleosUI artwork.",
      },
      {
        name: "speed",
        type: "number",
        default: String(config.speed),
        description:
          "Pictures per second. Use zero for manual navigation or negative values to reverse.",
      },
      {
        name: "spacing",
        type: "number",
        default: "1",
        description: "Space along the track, from 0.75 to 1.3.",
      },
      {
        name: config.effect,
        type: "number",
        default: "1",
        description:
          config.effect === "pitch"
            ? "Vertical rise of each turn."
            : "Intensity of the fold and edge streaks.",
      },
      {
        name: "controls",
        type: "boolean",
        default: "true",
        description: "Show previous, next and playback buttons.",
      },
      {
        name: "labels",
        type: "boolean",
        default: "true",
        description: "Display small corner labels and position.",
      },
      {
        name: "background",
        type: "string",
        default: config.background,
        description: "Stage and navigation button background.",
      },
      {
        name: "ink",
        type: "string",
        default: "#ffffff",
        description: "Foreground text and control color.",
      },
      {
        name: "className",
        type: "string",
        description: "Additional stage classes.",
      },
      {
        name: "style",
        type: "CSSProperties",
        description:
          "Override stage styles, including height (default " +
          (hero ? "100svh" : "460px") +
          ").",
      },
      ...(hero
        ? [
            {
              name: "eyebrow",
              type: "string",
              default: "Kleos Studio",
              description: "Studio name above the heading.",
            },
            {
              name: "title",
              type: "string",
              default: "Design in",
              description: "First part of the headline.",
            },
            {
              name: "accent",
              type: "string",
              default: "perspective.",
              description: "Muted part of the headline.",
            },
            {
              name: "description",
              type: "string",
              description: "Short supporting statement.",
            },
            {
              name: "primary",
              type: "{ label: string; href: string }",
              description: "Main call to action. Defaults to #work.",
            },
            {
              name: "secondary",
              type: "{ label: string; href: string }",
              description: "Secondary link. Defaults to #contact.",
            },
          ]
        : []),
    ],
  };
}
export function ArtStudy({
  config,
  compact,
  render,
}: {
  config: Config;
  compact: boolean;
  render: (props: Props) => ReactNode;
}) {
  const [options, setOptions] = useState<Props>(() => defaults(config));
  const hero = config.slug === "tunnel-hero";
  usePlaygroundCode(compact ? null : snippet(config, options));
  const stage = render({
    ...options,
    controls: !compact,
    labels: !compact && options.labels,
    style: {
      height: compact
        ? "100%"
        : hero
          ? "clamp(440px,65svh,640px)"
          : "clamp(360px,58svh,540px)",
      borderRadius: 14,
    },
  });
  if (compact) return <div className="h-full w-full">{stage}</div>;
  return (
    <div className="w-full min-w-0 space-y-5">
      {stage}
      <div className="grid gap-4 rounded-xl border border-hairline bg-surface p-4 text-sm sm:grid-cols-2">
        {(["speed", "spacing", config.effect] as const).map((key) => (
          <label key={key} className="grid gap-2 capitalize">
            {key} · {options[key]}
            <input
              type="range"
              min={
                key === "speed"
                  ? -1
                  : key === "spacing"
                    ? 0.75
                    : key === "pitch"
                      ? 0.65
                      : 0
              }
              max={key === "spacing" ? 1.3 : 1.5}
              step={0.01}
              value={options[key]}
              onChange={(e) =>
                setOptions({ ...options, [key]: +e.target.value })
              }
            />
          </label>
        ))}
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={options.labels}
            onChange={(e) =>
              setOptions({ ...options, labels: e.target.checked })
            }
          />
          Corner labels
        </label>
        {(["background", "ink"] as const).map((key) => (
          <ColorField
            key={key}
            label={key === "ink" ? "Text and controls" : "Stage background"}
            value={options[key]!}
            onChange={(v) => setOptions({ ...options, [key]: v })}
          />
        ))}
        {hero &&
          (["title", "accent"] as const).map((key) => (
            <label key={key} className="grid gap-1 capitalize">
              {key}
              <input
                maxLength={18}
                className="min-w-0 rounded-lg border border-hairline p-2"
                value={options[key]}
                onChange={(e) =>
                  setOptions({ ...options, [key]: e.target.value })
                }
              />
            </label>
          ))}
      </div>
    </div>
  );
}
