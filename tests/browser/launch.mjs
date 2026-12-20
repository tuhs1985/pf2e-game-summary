import { chromium, webkit } from "playwright";

export function launchBrowser() {
  const channel = process.env.BROWSER_CHANNEL || "msedge";
  return channel === "webkit" ? webkit.launch() : chromium.launch({ channel });
}
