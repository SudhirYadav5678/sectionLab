import { expect, test } from "@playwright/test";

test("anonymous visitor can browse and preview without source leakage", async ({ page }) => {
  await page.goto("/sections");
  await expect(page.getByRole("heading", { name: /Browse Shopify sections/i })).toBeVisible();
  await page.getByRole("link", { name: /Preview Atelier Split Hero/i }).click();
  await expect(page.getByRole("heading", { name: /Atelier Split Hero/i })).toBeVisible();
  await expect(page.locator("iframe[title*='sandboxed preview']")).toHaveAttribute("sandbox", "allow-scripts");
  await expect(page.getByText(/private object keys/i)).toBeVisible();

  const html = await page.content();
  expect(html).not.toContain("privateSourceObjectKey");
  expect(html).not.toContain("source.zip");
  expect(html).not.toContain("{% schema %}");
});

test("admin surface states authorization is enforced by the API", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByText(/Express RBAC/i)).toBeVisible();
  await expect(page.getByText(/Admin only/i).first()).toBeVisible();
});
