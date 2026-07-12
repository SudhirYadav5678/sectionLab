"use client";

import { useMemo, useState } from "react";
import { Expand, Monitor, RefreshCw, Smartphone, Tablet } from "lucide-react";
import { Button } from "./button";

const sizes = {
  desktop: 1180,
  tablet: 768,
  mobile: 390
};

export function PreviewViewer({ previewId, sectionName }: { previewId: string | null; sectionName: string }) {
  const [width, setWidth] = useState(sizes.desktop);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [nonce, setNonce] = useState(0);
  const srcDoc = useMemo(
    () => `
      <!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
      <style>
        body{margin:0;font-family:Inter,system-ui,sans-serif;background:#fff;color:#141414}
        .wrap{min-height:520px;display:grid;place-items:center;padding:40px;background:linear-gradient(135deg,#faf8f0,#ffffff)}
        .section{width:min(100%,1040px);display:grid;grid-template-columns:1.05fr .95fr;gap:28px;align-items:center}
        .copy{padding:34px;border:1px solid #ddd8c8;background:white}
        .eyebrow{font:600 12px ui-monospace;letter-spacing:.08em;text-transform:uppercase;color:#1f7a5a}
        h1{font-family:Georgia,serif;font-size:clamp(38px,6vw,74px);line-height:.95;margin:16px 0}
        p{font-size:18px;line-height:1.6;color:#565b61}
        .media{aspect-ratio:4/5;background:#1f7a5a;display:grid;place-items:center;color:white;position:relative;overflow:hidden}
        .media:before{content:"";position:absolute;inset:24px;border:1px solid rgba(255,255,255,.42)}
        .media strong{font-size:72px;font-family:Georgia,serif}
        .actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:22px}
        .actions span{padding:12px 16px;border:1px solid #161616;background:#161616;color:white}
        .actions span+span{background:white;color:#161616}
        @media(max-width:720px){.section{grid-template-columns:1fr}.copy{padding:24px}.media{aspect-ratio:16/10;order:-1}}
      </style></head><body><main class="wrap"><section class="section"><div class="copy"><div class="eyebrow">Live preview</div><h1>${sectionName}</h1><p>Sandboxed rendered preview artifact. Original Liquid, ZIP source, private object keys, docs, and source maps are not exposed here.</p><div class="actions"><span>Shop now</span><span>Learn more</span></div></div><div class="media"><strong>SL</strong></div></section></main></body></html>
    `,
    [sectionName]
  );

  return (
    <section id="preview" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-[.14em] text-accent">Interactive preview</p>
          <h2 className="font-display text-4xl font-semibold">Inspect the section before checkout</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setWidth(sizes.desktop)} aria-label="Desktop preview width">
            <Monitor className="size-4" />
          </Button>
          <Button variant="secondary" onClick={() => setWidth(sizes.tablet)} aria-label="Tablet preview width">
            <Tablet className="size-4" />
          </Button>
          <Button variant="secondary" onClick={() => setWidth(sizes.mobile)} aria-label="Mobile preview width">
            <Smartphone className="size-4" />
          </Button>
          <input
            aria-label="Custom preview width"
            className="h-11 w-28 rounded-control border border-line bg-white px-3 text-sm"
            type="number"
            min={320}
            max={1400}
            value={width}
            onChange={(event) => setWidth(Math.min(1400, Math.max(320, Number(event.target.value))))}
          />
          <Button variant="secondary" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
            {theme === "light" ? "Dark canvas" : "Light canvas"}
          </Button>
          <Button variant="secondary" onClick={() => setNonce((value) => value + 1)} aria-label="Refresh preview">
            <RefreshCw className="size-4" />
          </Button>
          <Button variant="secondary" onClick={() => document.documentElement.requestFullscreen?.()} aria-label="Full screen preview">
            <Expand className="size-4" />
          </Button>
        </div>
      </div>
      <div className={theme === "light" ? "rounded-card border border-line bg-white p-4" : "rounded-card border border-ink bg-ink p-4"}>
        <div className="mx-auto transition-all" style={{ width: "100%", maxWidth: width }}>
          <iframe
            key={`${previewId}-${nonce}`}
            title={`${sectionName} sandboxed preview`}
            sandbox="allow-scripts"
            srcDoc={srcDoc}
            className="h-[620px] w-full rounded-control border border-line bg-white"
          />
        </div>
      </div>
    </section>
  );
}
