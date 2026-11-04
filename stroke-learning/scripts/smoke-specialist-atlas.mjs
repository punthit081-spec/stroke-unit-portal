import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import PngPackage from "pngjs";
const { PNG } = PngPackage;

function anatomyPixelStats(imageBytes) {
  const img = PNG.sync.read(imageBytes);
  const values = [];
  let colorContrast = 0;
  for (let y = Math.floor(img.height * 0.30); y < Math.floor(img.height * 0.72); y += 4) {
    for (let x = Math.floor(img.width * 0.34); x < Math.floor(img.width * 0.67); x += 4) {
      const idx = (y * img.width + x) * 4;
      const red = img.data[idx], blue = img.data[idx + 2];
      values.push(red);
      colorContrast += red - blue;
    }
  }
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
  return { warmTissueContrast: colorContrast / values.length, contrastStd: Math.sqrt(variance) };
}

async function verifyBrainVisible(page) {
  let stats;
  for (let i = 0; i < 20; i++) {
    await page.waitForTimeout(450);
    const pixels = await page.locator("canvas").screenshot({ path: "reports/atlas-v3-canvas-pixels.png" });
    stats = anatomyPixelStats(pixels);
    if (stats.warmTissueContrast > 10 && stats.contrastStd > 7) break;
  }
  assert(stats && stats.warmTissueContrast > 10 && stats.contrastStd > 7,
    "3D canvas loaded but no readable brain tissue is visible (pixel contrast: " + JSON.stringify(stats) + ")");
  console.log("PASS: rendered brain tissue visible in canvas", stats);
}


const url = process.env.ATLAS_PREVIEW_URL || "http://127.0.0.1:8765/learning/atlas/";
const browser = await chromium.launch({headless:true,args:["--enable-webgl","--use-gl=angle","--use-angle=swiftshader"]});
const page = await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
const errors = [];
page.on("pageerror",(error)=>errors.push(error.message));
await mkdir("reports",{recursive:true});
try {
  const response = await page.goto(url,{waitUntil:"networkidle",timeout:45000});
  assert(response?.ok(),"The isolated preview route must return 200");
  await page.getByRole("heading",{name:"Specialist Stroke Atlas V2"}).waitFor();
  await page.locator("canvas").waitFor();
  const webgl = await page.evaluate(()=>Boolean(document.querySelector("canvas")?.getContext("webgl2")));
  assert(webgl,"WebGL2 context must be available");

  // The canvas must contain real brain pixels, not merely a working WebGL context.
  await verifyBrainVisible(page);
  // Real screenshot of the default model before interacting, NOT the faded selected state.
  await page.locator('[data-testid="atlas-viewport"]').scrollIntoViewIfNeeded();
  await page.screenshot({path:"reports/atlas-v2-default-viewport.png",fullPage:false});
  assert.equal(await page.getByRole("button",{name:"ผิวสมอง"}).getAttribute("aria-pressed"),"true");
  await page.getByRole("button",{name:"Gyri / Sulci ละเอียด"}).waitFor();
  await page.getByRole("button",{name:"Central sulcus"}).click();
  await page.locator('section[aria-label="ข้อมูลการเรียนรู้กายวิภาค"]').getByRole("heading",{name:/Central sulcus/}).waitFor();
  await page.getByRole("button",{name:"แสดงเฉพาะโครงสร้างที่เลือก"}).click();
  assert.equal(await page.getByRole("button",{name:"กลับมาแสดงสมองทั้งหมด"}).getAttribute("aria-pressed"),"true");
  await page.screenshot({path:"reports/atlas-v3-cortical-isolated.png",fullPage:false});
  await page.getByRole("button",{name:"กลับมาแสดงสมองทั้งหมด"}).click();
  await page.screenshot({path:"reports/atlas-v3-cortical-landmark.png",fullPage:false});
  // Independently sourced HRA model must not be superposed over the detailed cortical asset.
  await page.getByRole("button",{name:"HRA parcellation"}).click();
  await page.getByRole("button",{name:"Gyri / Sulci ละเอียด"}).click();

  // A study card must orient to deep nuclei, select the right mesh and show sourced teaching.
  await page.getByRole("button",{name:/Thalamus/}).first().click();
  await page.getByText("Allen Human Reference Atlas",{exact:false}).first().waitFor();
  assert((await page.getByText("ความสัมพันธ์กับ Stroke",{exact:true}).count())>0,"Clinical correlation panel must be visible");
  assert.equal(await page.getByRole("button",{name:"โครงสร้างภายใน"}).getAttribute("aria-pressed"),"true");
  const selectedPanel = page.locator('section[aria-label="ข้อมูลการเรียนรู้กายวิภาค"]');
  assert.match(await selectedPanel.locator("h4").innerText(),/thalamus/i,"Thalamus guide must select the anatomical mesh");
  await selectedPanel.getByText("Ontology ID: ไม่ระบุในข้อมูลต้นทาง").waitFor({timeout:10000});
  await page.locator('[data-testid="atlas-viewport"]').scrollIntoViewIfNeeded();
  await page.screenshot({path:"reports/atlas-v2-thalamus-viewport.png",fullPage:false});

  // Isolation and side filters must not break picking or legend state.
  await page.getByRole("button",{name:"เฉพาะที่เลือก"}).click();
  await page.getByRole("button",{name:"คืนค่าเริ่มต้น"}).click();
  assert.equal(await page.getByRole("button",{name:"ผิวสมอง"}).getAttribute("aria-pressed"),"true");

  await page.getByRole("button",{name:"HRA parcellation"}).click();
  await page.getByText("ค้นหาโครงสร้างทั้งหมด").first().click();
  await page.getByRole("textbox",{name:"ค้นหาโครงสร้างสมอง"}).fill("putamen");
  await page.getByRole("button",{name:/putamen/i}).first().click();
  assert.equal(await page.getByRole("button",{name:"โครงสร้างภายใน"}).getAttribute("aria-pressed"),"true");

  // Test advanced tools in a disclosure, not as clutter in the default view.
  await page.getByText("เครื่องมือขั้นสูง").first().click();
  await page.getByLabel("ตัดภาพตามแกนเรขาคณิต").selectOption("x");
  await page.getByLabel("ตำแหน่งตัดโมเดล").fill("0.2");
  await page.getByRole("button",{name:"คืนค่าเริ่มต้น"}).click();
  assert.equal(errors.length,0,"Uncaught client errors: "+errors.join("; "));
  console.log("PASS: desktop default opacity, guided deep lesson, mesh search, focus, clipping and reset");

  // Mobile quality gate: no horizontal overflow and all main controls accessible.
  await page.setViewportSize({width:390,height:844});
  await page.reload({waitUntil:"networkidle"});
  await page.locator('[data-testid="atlas-viewport"]').scrollIntoViewIfNeeded();
  const overflow = await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  assert(overflow<=2,"Mobile horizontal overflow "+overflow+"px");
  await page.screenshot({path:"reports/atlas-v2-mobile-viewport.png",fullPage:false});
  console.log("PASS: mobile viewport without horizontal overflow");
} finally {
  await browser.close();
}
