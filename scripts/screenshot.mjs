// Visual-QA screenshot path for KiForge.
//
// Drives the running web preview with the system Chrome (via playwright-core,
// no bundled browser) and captures every screen at the minimum supported
// window width (1180x760) plus a comfortable width (1440x960). Workspace
// screens are reached by actually creating a project and adding parts through
// the UI, so the shots reflect real rendered state — not fixtures.
//
// Usage:
//   bun run dev            # in one shell (serves http://localhost:1420)
//   bun run screenshot     # in another (or: BASE_URL=... node scripts/screenshot.mjs)
//
// Output: .screenshots/<width>/<name>.png  (gitignored)

import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const BASE = process.env.BASE_URL ?? "http://localhost:1420";
const OUT = ".screenshots";
const SIZES = [
  { w: 1180, h: 760 },
  { w: 1440, h: 960 }
];

const browser = await chromium.launch({ channel: "chrome", headless: true });

for (const { w, h } of SIZES) {
  const dir = `${OUT}/${w}x${h}`;
  await mkdir(dir, { recursive: true });

  const context = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: 1
  });
  const page = await context.newPage();

  const shot = async (name) => {
    await page.waitForTimeout(500); // settle fonts + transitions
    await page.screenshot({ path: `${dir}/${name}.png` });
    console.log(`  ${w}x${h}  ${name}.png`);
  };
  const go = async (hash) => {
    await page.goto(`${BASE}/#${hash}`, { waitUntil: "networkidle" });
  };

  console.log(`\n[${w}x${h}]`);

  // Outer shell pages
  await go("/projects");
  await shot("01-projects-empty");
  await go("/projects/new");
  await shot("02-new-project");
  await go("/templates");
  await shot("03-templates");
  await go("/library");
  await shot("04-library");
  await go("/settings");
  await shot("05-settings");

  // Create a project through the form, then exercise the workspace.
  try {
    await go("/projects/new");
    await page.getByRole("button", { name: /create project/i }).click();
    await page.waitForURL(/#\/workspace\//, { timeout: 8000 });
    await shot("06-workspace-components-empty");

    const addButtons = page.getByRole("button", { name: /add to project/i });
    const count = Math.min(await addButtons.count(), 3);
    for (let i = 0; i < count; i += 1) {
      await addButtons.nth(0).click(); // list re-renders; always click the first
      await page.waitForTimeout(250);
    }
    await shot("07-workspace-components-populated");

    await go("/workspace/connections");
    await shot("08-workspace-connections");

    await go("/workspace/overview");
    await shot("09-workspace-overview");

    // Projects list now has the created project card.
    await go("/projects");
    await shot("10-projects-populated");
  } catch (error) {
    console.warn(`  workspace flow failed at ${w}x${h}: ${error.message}`);
    await shot("06-workspace-flow-failed");
  }

  await context.close();
}

await browser.close();
console.log(`\nDone. See ${OUT}/`);
