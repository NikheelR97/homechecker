import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import lighthouse from "lighthouse";
import { launch } from "chrome-launcher";

const repoRoot = resolve(import.meta.dirname, "..");
const tempDir = resolve(repoRoot, ".tmp", "lighthouse-temp");
const profileDir = resolve(repoRoot, ".tmp", "chrome-profile");
const reportDir = resolve(repoRoot, "docs", "lighthouse");
const reportBaseName = "homechecker-desktop.report";
const targetUrl = "http://127.0.0.1:3000";

mkdirSync(tempDir, { recursive: true });
mkdirSync(profileDir, { recursive: true });
mkdirSync(reportDir, { recursive: true });

const chrome = await launch({
  chromeFlags: ["--headless=new", `--user-data-dir=${profileDir}`],
  userDataDir: false,
});

try {
  const runnerResult = await lighthouse(targetUrl, {
    logLevel: "silent",
    output: ["json", "html"],
    port: chrome.port,
    preset: "desktop",
  });

  if (!runnerResult || !runnerResult.report) {
    throw new Error("Lighthouse did not return a report payload.");
  }

  const reports = Array.isArray(runnerResult.report)
    ? runnerResult.report
    : [runnerResult.report];
  const [jsonReport, htmlReport] = reports;

  if (!jsonReport || !htmlReport) {
    throw new Error("Lighthouse did not return both JSON and HTML reports.");
  }

  writeFileSync(resolve(reportDir, `${reportBaseName}.json`), jsonReport);
  writeFileSync(resolve(reportDir, `${reportBaseName}.html`), htmlReport);
} finally {
  await chrome.kill();
}
