import { describe, expect, it } from "vitest";
import AdmZip from "adm-zip";
import { extractSchemaBlock, validateSectionPackage } from "./index.js";

function demoZip(extra?: (zip: AdmZip) => void) {
  const zip = new AdmZip();
  zip.addFile(
    "sections/demo.liquid",
    Buffer.from("<section>{{ section.settings.heading }}</section>{% schema %}{\"name\":\"Demo\",\"settings\":[]}{% endschema %}")
  );
  zip.addFile(
    "manifest.json",
    Buffer.from(
      JSON.stringify({
        packageName: "Demo",
        slug: "demo",
        version: "1.0.0",
        entry: "sections/demo.liquid",
        assets: [],
        snippets: [],
        licenseType: "single-store"
      })
    )
  );
  extra?.(zip);
  return zip.toBuffer();
}

describe("section package validation", () => {
  it("accepts a valid source package", () => {
    expect(validateSectionPackage(demoZip()).ok).toBe(true);
  });

  it("rejects invalid schema JSON", () => {
    expect(() => extractSchemaBlock("{% schema %}{ broken }{% endschema %}")).toThrow();
  });

  it("rejects path traversal", () => {
    const result = validateSectionPackage(
      demoZip((zip) => zip.addFile("../secret.txt", Buffer.from("nope")))
    );
    expect(result.ok).toBe(false);
  });

  it("rejects unsupported files", () => {
    const result = validateSectionPackage(
      demoZip((zip) => zip.addFile("assets/run.sh", Buffer.from("echo nope")))
    );
    expect(result.ok).toBe(false);
  });
});
