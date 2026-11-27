// Renders the scenes of examples/images.ts to images/<name>.png in headless Chrome and lists them in authoring/spec.json
// (the first is the package's main image). Every path comes from this script's own folder.
//   node authoring/render_images.mjs          (CHROME may name the Chrome binary; TMPDIR where scratch files go)
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const component = join(dirname(fileURLToPath(import.meta.url)), "..");
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const LIMIT = 2 * 1024 * 1024;
const { scenes } = await import(pathToFileURL(join(component, "examples", "images.ts")).href);

function pngSize(file) {
  const head = readFileSync(file).subarray(0, 24);
  if (head.subarray(0, 8).toString("binary") !== "\x89PNG\r\n\x1a\n") throw new Error(`${file} is not a PNG`);
  return [head.readUInt32BE(16), head.readUInt32BE(20)];
}

function shoot(page, shot, width, height, profile) {
  const argv = ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--force-device-scale-factor=1",
    `--user-data-dir=${profile}`, `--window-size=${width},${height}`, "--virtual-time-budget=2000", `--screenshot=${shot}`, pathToFileURL(page).href];
  for (let attempt = 1; ; attempt++) {
    try {
      execFileSync(chrome, argv, { stdio: "pipe", timeout: 120_000 });
      return;
    } catch (error) {
      if (attempt === 3) throw error;
    }
  }
}

if (scenes.length === 0 || scenes.length > 12) throw new Error(`a package lists 1 to 12 images, not ${scenes.length}`);
const images = join(component, "images");
const work = mkdtempSync(join(tmpdir(), "booking-calendar-images-"));
try {
  rmSync(images, { recursive: true, force: true });
  mkdirSync(images);
  const listed = [];
  for (const [index, scene] of scenes.entries()) {
    if (scene.caption.length > 140) throw new Error(`${scene.name}: a caption has at most 140 characters`);
    const page = join(work, `${scene.name}.html`);
    writeFileSync(page, scene.html());
    const shot = join(images, `${scene.name}.png`);
    shoot(page, shot, scene.width, scene.height, join(work, `profile-${index}`));
    const [width, height] = pngSize(shot);
    if (width !== scene.width || height !== scene.height) throw new Error(`${scene.name}: Chrome gave ${width}x${height}, not ${scene.width}x${scene.height}`);
    if (statSync(shot).size > LIMIT) throw new Error(`${scene.name}: the image is over 2 MiB`);
    listed.push({ path: `images/${scene.name}.png`, caption: scene.caption, platform: "web", width, height });
    console.log(`images/${scene.name}.png ${width}x${height} ${statSync(shot).size} bytes`);
  }
  const specPath = join(component, "authoring", "spec.json");
  const spec = JSON.parse(readFileSync(specPath, "utf8"));
  spec.images = listed;
  writeFileSync(specPath, JSON.stringify(spec, null, 2) + "\n");
} finally {
  rmSync(work, { recursive: true, force: true });
}
