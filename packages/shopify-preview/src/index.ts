import AdmZip from "adm-zip";
import { Liquid } from "liquidjs";
import { z } from "zod";

const MAX_ZIP_BYTES = 20 * 1024 * 1024;
const MAX_COMPRESSION_RATIO = 100;
const ALLOWED_PREFIXES = ["sections/", "assets/", "snippets/", "locales/", "README.md", "LICENSE.txt", "manifest.json"];
const BLOCKED_EXTENSIONS = new Set([".exe", ".dll", ".so", ".dylib", ".sh", ".bat", ".cmd", ".ps1", ".php", ".rb", ".py", ".jar"]);

export const packageManifestSchema = z.object({
  packageName: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  version: z.string().min(1),
  entry: z.string().regex(/^sections\/[^/]+\.liquid$/),
  assets: z.array(z.string()).optional().default([]),
  snippets: z.array(z.string()).optional().default([]),
  supportedTemplates: z.array(z.string()).optional().default([]),
  compatibilityNotes: z.string().optional(),
  preview: z.record(z.unknown()).optional().default({}),
  licenseType: z.string().min(1)
});

export type PackageValidationResult =
  | {
      ok: true;
      manifest: z.infer<typeof packageManifestSchema>;
      sectionFiles: string[];
      includedFiles: string[];
      schema: unknown;
    }
  | { ok: false; errors: string[] };

const hasAllowedPrefix = (entryName: string) =>
  ALLOWED_PREFIXES.some((prefix) => entryName === prefix || entryName.startsWith(prefix));

const normalizedEntryName = (entryName: string) => entryName.replaceAll("\\", "/");

const extensionOf = (entryName: string) => {
  const index = entryName.lastIndexOf(".");
  return index === -1 ? "" : entryName.slice(index).toLowerCase();
};

export function extractSchemaBlock(liquidSource: string): unknown {
  const matches = [...liquidSource.matchAll(/{%\s*schema\s*%}([\s\S]*?){%\s*endschema\s*%}/g)];
  if (matches.length !== 1) {
    throw new Error("A section file must contain exactly one schema block.");
  }

  const schemaJson = matches[0]?.[1]?.trim();
  if (!schemaJson) {
    throw new Error("Schema block is empty.");
  }

  const parsed = JSON.parse(schemaJson) as unknown;
  const schema = z
    .object({
      name: z.string().min(1),
      settings: z.array(z.record(z.unknown())).optional(),
      blocks: z.array(z.record(z.unknown())).optional(),
      presets: z.array(z.record(z.unknown())).optional()
    })
    .passthrough()
    .parse(parsed);

  return schema;
}

export function validateSectionPackage(buffer: Buffer): PackageValidationResult {
  const errors: string[] = [];

  if (buffer.byteLength > MAX_ZIP_BYTES) {
    return { ok: false, errors: [`ZIP exceeds the ${MAX_ZIP_BYTES} byte limit.`] };
  }

  let zip: AdmZip;
  try {
    zip = new AdmZip(buffer);
  } catch {
    return { ok: false, errors: ["Uploaded file is not a valid ZIP archive."] };
  }

  const entries = zip.getEntries();
  const fileNames = entries.filter((entry) => !entry.isDirectory).map((entry) => normalizedEntryName(entry.entryName));
  const sectionFiles = fileNames.filter((name) => /^sections\/[^/]+\.liquid$/.test(name));

  if (sectionFiles.length < 1) {
    errors.push("Package must contain at least one Liquid section file in sections/.");
  }

  for (const entry of entries) {
    const name = normalizedEntryName(entry.entryName);
    if (name.includes("../") || name.startsWith("/") || /^[a-zA-Z]:/.test(name)) {
      errors.push(`Path traversal is not allowed: ${name}`);
    }
    if (!entry.isDirectory && !hasAllowedPrefix(name)) {
      errors.push(`Unsupported file location: ${name}`);
    }
    if (BLOCKED_EXTENSIONS.has(extensionOf(name))) {
      errors.push(`Executable or unsupported file type rejected: ${name}`);
    }
    if (!entry.isDirectory) {
      const compressed = Math.max(entry.header.compressedSize, 1);
      const ratio = entry.header.size / compressed;
      if (ratio > MAX_COMPRESSION_RATIO) {
        errors.push(`Suspicious compression ratio rejected for ${name}.`);
      }
    }
  }

  const manifestEntry = zip.getEntry("manifest.json");
  if (!manifestEntry) {
    errors.push("manifest.json is required.");
  }

  let manifest: z.infer<typeof packageManifestSchema> | undefined;
  if (manifestEntry) {
    try {
      manifest = packageManifestSchema.parse(JSON.parse(manifestEntry.getData().toString("utf8")));
      const references = [manifest.entry, ...manifest.assets, ...manifest.snippets];
      for (const reference of references) {
        if (!fileNames.includes(reference)) {
          errors.push(`Manifest references a missing file: ${reference}`);
        }
      }
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "manifest.json is invalid.");
    }
  }

  let schema: unknown;
  const entrySection = manifest?.entry ?? sectionFiles[0];
  if (entrySection) {
    try {
      const sectionEntry = zip.getEntry(entrySection);
      if (!sectionEntry) {
        errors.push("Entry section file was not found.");
      } else {
        schema = extractSchemaBlock(sectionEntry.getData().toString("utf8"));
      }
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "Invalid section schema block.");
    }
  }

  if (errors.length > 0 || !manifest) {
    return { ok: false, errors };
  }

  return { ok: true, manifest, sectionFiles, includedFiles: fileNames, schema };
}

export function readZipTextEntry(buffer: Buffer, entryName: string) {
  const normalized = normalizedEntryName(entryName);
  if (normalized.includes("../") || normalized.startsWith("/") || /^[a-zA-Z]:/.test(normalized)) {
    throw new Error("Unsafe ZIP entry path.");
  }
  const zip = new AdmZip(buffer);
  const entry = zip.getEntry(normalized);
  if (!entry || entry.isDirectory) {
    throw new Error(`ZIP entry not found: ${normalized}`);
  }
  return entry.getData().toString("utf8");
}

const liquid = new Liquid({
  strictFilters: true,
  strictVariables: false,
  cache: false,
  dynamicPartials: false,
  fs: {
    existsSync: () => false,
    readFileSync: () => {
      throw new Error("Filesystem includes are disabled.");
    },
    resolve: () => {
      throw new Error("Filesystem includes are disabled.");
    },
    dirname: () => "/",
    sep: "/"
  } as any
});

liquid.registerFilter("money", (value: number) => `$${(Number(value) / 100).toFixed(2)}`);
liquid.registerFilter("image_url", (value: string) => value);
liquid.registerFilter("escape", (value: string) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
);

export async function renderRestrictedLiquid(source: string, context: Record<string, unknown>, timeoutMs = 3000) {
  const withoutSchema = source.replace(/{%\s*schema\s*%}[\s\S]*?{%\s*endschema\s*%}/g, "");
  const render = liquid.parseAndRender(withoutSchema, {
    section: { settings: {}, blocks: [] },
    shop: { name: "Demo Shop", currency: "USD" },
    routes: { root_url: "/" },
    ...context
  });

  const html = await Promise.race([
    render,
    new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("Preview render timed out.")), timeoutMs);
    })
  ]);

  return String(html)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/sourceMappingURL=.*$/gm, "");
}
