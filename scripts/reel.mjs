// Dựng video khung thiệp: Phú nhảy trên sân khấu 3D (/chill/reel) -> public/invite-media.mp4.
// Cách chạy: `npm run dev` ở cổng 3001, rồi `PLAYWRIGHT=<đường dẫn playwright/index.mjs> CHROME=<chrome> node scripts/reel.mjs`.
// Chụp 60 khung/giây rồi trộn từng cặp khung để có nhoè chuyển động, ra 30 khung/giây, thêm vignette và hạt phim.
import { mkdirSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const { chromium } = await import(process.env.PLAYWRIGHT ?? "playwright");
const url = process.env.URL ?? "http://localhost:3001/chill/reel", dir = join(tmpdir(), "reel-frames"), FPS = 60;
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 720, height: 900 } });
await p.goto(url); await p.waitForFunction(() => window.reelReady, null, { timeout: 120000 });
const { LOOP } = await p.evaluate(() => window.REEL), n = Math.round(LOOP * FPS);
for (let i = 0; i < n; i++) {
  await p.evaluate((t) => window.renderFrame(t), i / FPS);
  await p.locator("canvas").screenshot({ path: join(dir, `f${String(i).padStart(4, "0")}.png`) });
}
await b.close();
const out = new URL("../public/invite-media.mp4", import.meta.url).pathname;
const r = spawnSync("ffmpeg", ["-y", "-framerate", String(FPS), "-i", join(dir, "f%04d.png"), "-vf", "tmix=frames=2,fps=30,vignette=PI/7,noise=alls=3:allf=t,eq=saturation=1.15:contrast=1.03", "-c:v", "libx264", "-crf", "27", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", out], { stdio: "inherit" });
if (r.status) process.exit(r.status);
console.log("ok", out);
