import { execFileSync, spawnSync } from "node:child_process";
import { accessSync, chmodSync, readdirSync } from "node:fs";

// Keep static builds (including GitHub Actions) usable without a system D2 installation.
const version = spawnSync("d2", ["--version"], { encoding: "utf8" });
const render = version.stdout?.trim() === "v0.11.0";
if (!render)
  console.log("Using checked-in SVGs. Install D2 v0.11.0 to regenerate them.");

for (const file of readdirSync("diagrams").filter((name) =>
  name.endsWith(".d2"),
)) {
  const svg = "public/diagrams/" + file.replace(/\.d2$/, ".svg");
  if (render) {
    execFileSync("d2", ["--sketch", "--pad", "18", "diagrams/" + file, svg], {
      stdio: "inherit",
    });
    chmodSync(svg, 0o644);
  } else {
    accessSync(svg);
  }
}
