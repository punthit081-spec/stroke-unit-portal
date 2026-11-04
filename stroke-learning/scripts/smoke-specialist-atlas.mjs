// Browser smoke test for the isolated, static-exported Specialist Atlas preview.
// Run from stroke-learning after installing playwright, with exported /learning/ assets served at localhost:8765.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const url = process.env.ATLAS_PREVIEW_URL || "http://127.0.0.1:8765/learning/atlas/";
const browser = await chromium.launch({
  headless: true,
  args: ["--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader"]
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
try {
  const response = await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
  assert(response?.ok(), "Atlas static route did not respond successfully");
  await page.getByRole("heading", { name: "Specialist Stroke Atlas V2" }).waitFor({ timeout: 30000 });
  await page.locator("canvas").first().waitFor({ timeout: 30000 });
  const canRender3D = await page.evaluate(() => !!document.querySelector("canvas")?.getContext("webgl2"));
  assert(canRender3D, "Browser could not create a WebGL2 context");
  await page.getByRole("textbox", { name: "ค้นหาโครงสร้างสมอง" }).fill("putamen");
  await page.getByRole("button", { name: /putamen/i }).first().click();
  await page.getByText(/Mesh: Allen_putamen/).waitFor({ timeout: 15000 });
  await page.getByLabel("ตัดภาพตามแกนเรขาคณิต").selectOption("x");
  await page.getByLabel("ตำแหน่งตัดโมเดล").fill("0.15");
  await page.getByRole("button", { name: /รีเซ็ตมุมมอง/ }).click();
  await page.getByText("การตัดภาพเป็น clipping geometry ตามแกนโมเดล ไม่ใช่ภาพตัด MRI/CT และไม่ได้สร้างพื้นผิวปิดรอยตัด").waitFor({timeout:15000});
  await page.getByRole("textbox", { name: "ค้นหาโครงสร้างสมอง" }).fill("thalamus");
  await page.getByRole("button", { name: /thalamus/i }).first().click();
  await page.getByText(/Mesh: Allen_thalamus/).waitFor({ timeout: 15000 });
  await mkdir("reports", { recursive: true });
  await page.screenshot({ path: "reports/specialist-atlas-browser-smoke.png", fullPage: true });
  assert.equal(errors.length, 0, "Uncaught browser errors: " + errors.join("; "));
  console.log("PASS: static route, WebGL2, search, anatomy selection, clipping, reset, screenshot");
} finally {
  await browser.close();
}
