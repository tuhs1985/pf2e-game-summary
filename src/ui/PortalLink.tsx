import { useSyncExternalStore } from "react";

const browser = window.matchMedia("(display-mode: browser)");

function subscribe(notify: () => void) {
  browser.addEventListener("change", notify);
  document.addEventListener("fullscreenchange", notify);
  return () => {
    browser.removeEventListener("change", notify);
    document.removeEventListener("fullscreenchange", notify);
  };
}

function inBrowser() {
  // Some iOS home-screen launches report their mode only on navigator.
  const homeScreen = "standalone" in navigator && navigator.standalone === true;
  return browser.matches && !document.fullscreenElement && !homeScreen;
}

export function PortalLink() {
  const visible = useSyncExternalStore(subscribe, inBrowser);
  if (!visible) return null;

  return (
    <a
      className="return-btn"
      href="https://tools.tuhsrpg.com/"
      aria-label="Return to PF2e Suite Portal"
      onTouchEnd={(event) => {
        // The first tap reveals the destination. A second tap follows the link.
        if (document.activeElement !== event.currentTarget) {
          event.preventDefault();
          event.currentTarget.focus({ preventScroll: true });
        }
      }}
    >
      <span aria-hidden="true">⋮</span>
      <span>← Return</span>
    </a>
  );
}
