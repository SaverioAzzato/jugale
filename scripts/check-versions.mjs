import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const packageVersion = JSON.parse(read("package.json")).version;
const packageLock = JSON.parse(read("package-lock.json"));
const packageLockVersion = packageLock.version;
const tauriVersion = JSON.parse(read("src-tauri/tauri.conf.json")).version;

const cargoToml = read("src-tauri/Cargo.toml");
const cargoTomlVersion = cargoToml.match(
  /^\[package\][\s\S]*?^version\s*=\s*"([^"]+)"/m,
)?.[1];

const cargoLock = read("src-tauri/Cargo.lock");
const cargoLockVersion = cargoLock.match(
  /^name = "jugale"\nversion = "([^"]+)"/m,
)?.[1];

const versions = {
  "package.json": packageVersion,
  "package-lock.json": packageLockVersion,
  "src-tauri/tauri.conf.json": tauriVersion,
  "src-tauri/Cargo.toml": cargoTomlVersion,
  "src-tauri/Cargo.lock": cargoLockVersion,
};

const missing = Object.entries(versions).filter(([, version]) => !version);
if (missing.length > 0) {
  console.error(`Could not read the app version from: ${missing.map(([path]) => path).join(", ")}`);
  process.exit(1);
}

const mismatches = Object.entries(versions).filter(([, version]) => version !== packageVersion);
if (mismatches.length > 0) {
  console.error(`App versions must all match package.json (${packageVersion}):`);
  for (const [path, version] of mismatches) console.error(`- ${path}: ${version}`);
  console.error("Run scripts/set-version.sh <version> to update them together.");
  process.exit(1);
}

const cargoPackages = new Map(Array.from(
  cargoLock.matchAll(/^name = "([^"]+)"\r?\nversion = "([^"]+)"/gm),
  ([, name, version]) => [name, version],
));
const tauriPairs = [
  ["tauri", "@tauri-apps/api"],
  ...["dialog", "fs", "http", "opener", "process", "updater"].map((plugin) => [
    `tauri-plugin-${plugin}`, `@tauri-apps/plugin-${plugin}`,
  ]),
];
const majorMinor = (version) => version?.split(".").slice(0, 2).join(".");
const tauriMismatches = [];
for (const [crate, npm] of tauriPairs) {
  const rustVersion = cargoPackages.get(crate);
  const npmVersion = packageLock.packages?.[`node_modules/${npm}`]?.version;
  if (!rustVersion || !npmVersion || majorMinor(rustVersion) !== majorMinor(npmVersion)) {
    tauriMismatches.push(`${crate} (${rustVersion ?? "missing"}) and ${npm} (${npmVersion ?? "missing"})`);
  }
}
if (tauriMismatches.length > 0) {
  console.error("Tauri Rust and npm packages must share their major and minor versions:");
  for (const mismatch of tauriMismatches) console.error(`- ${mismatch}`);
  process.exit(1);
}

console.log(`App versions match: ${packageVersion}. Tauri Rust and npm versions are aligned.`);
