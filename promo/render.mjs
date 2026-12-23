/* node promo/render.mjs [--fps 60] [--workers 4] [--lang en] [--format square] [--audio file.wav] [--out file.mp4]
   node promo/render.mjs --stills 1,2.5,7 --out dir      (check frames)
   Needs Playwright with Chromium, and ffmpeg. */
import http from "node:http";
import { createRequire } from "node:module";
import { spawn, execFileSync } from "node:child_process";
import { readFile, mkdir, rm, writeFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : process.argv[i + 1]; };
const format = arg("format", "vertical"); // or square
const DURATION = 48, fps = Number(arg("fps", 60)), workers = Number(arg("workers", 4));

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".ttf": "font/ttf" };
const server = http.createServer(async (req, res) => {
  const file = path.join(root, path.normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)));
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream" }).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const url = `http://127.0.0.1:${server.address().port}/promo/index.html?lang=${arg("lang", "he")}&format=${format}`;

async function open() {
  // One tile per layer: Chromium depth-sorts tiles separately and can drop some of them in 3D scenes.
  const browser = await chromium.launch({ args: ["--default-tile-width=4096", "--default-tile-height=4096", "--num-raster-threads=1"] });
  const page = await browser.newPage({ viewport: { width: 1080, height: format === "square" ? 1080 : 1920 }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => { console.error("page error:", e.stack); process.exit(1); });
  await page.goto(url);
  await page.waitForFunction("window.ready === true", null, { timeout: 30000 });
  return { browser, page };
}

const stills = arg("stills");
if (stills) {
  const out = arg("out"), times = stills.split(",").map(Number);
  await mkdir(out, { recursive: true });
  await Promise.all(Array.from({ length: workers }, async (_, w) => {
    const { browser, page } = await open();
    for (let i = w; i < times.length; i += workers) {
      await page.evaluate((t) => seek(t), times[i]);
      await page.screenshot({ path: path.join(out, `${String(i).padStart(3, "0")}.png`) });
    }
    await browser.close();
  }));
} else {
  const total = DURATION * fps, tmp = await mkdtemp(path.join(tmpdir(), "promo-"));
  // Each worker renders one contiguous part of the timeline to a near-lossless file.
  const parts = await Promise.all(Array.from({ length: workers }, async (_, w) => {
    const a = Math.round((total * w) / workers), b = Math.round((total * (w + 1)) / workers);
    const file = path.join(tmp, `${w}.mp4`);
    const ff = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", String(fps), "-i", "-",
      "-c:v", "libx264", "-preset", "ultrafast", "-crf", "8", "-pix_fmt", "yuv420p", "-threads", "1", file], { stdio: ["pipe", "inherit", "inherit"] });
    const { browser, page } = await open();
    for (let f = a; f < b; f++) {
      await page.evaluate((t) => seek(t), f / fps);
      const shot = await page.screenshot({ type: "jpeg", quality: 96 });
      if (!ff.stdin.write(shot)) await new Promise((r) => ff.stdin.once("drain", r));
      if ((f - a) % 200 === 199) console.log(`worker ${w}: ${f - a + 1}/${b - a}`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.once("close", r));
    await browser.close();
    return file;
  }));
  const list = path.join(tmp, "list.txt");
  await writeFile(list, parts.map((p) => `file '${p}'`).join("\n"));
  const audio = arg("audio");
  execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", list, ...(audio ? ["-i", audio] : []),
    "-vf", "scale=in_range=tv:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
    "-c:v", "libx264", "-preset", "medium", "-crf", arg("crf", "19"), "-maxrate", "9M", "-bufsize", "18M",
    ...(audio ? ["-c:a", "aac", "-b:a", "256k", "-ar", "48000"] : []),
    "-movflags", "+faststart", "-t", String(DURATION), arg("out")], { stdio: "inherit" });
  await rm(tmp, { recursive: true });
}
server.close();
