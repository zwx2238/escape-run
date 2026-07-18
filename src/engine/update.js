// Service-worker registration + update flow.
//
// Keeps an installed app current without anyone clearing site data:
//  • registers the SW (with updateViaCache:"none" so the script is always
//    revalidated),
//  • checks for a new version on load and whenever the tab is refocused,
//  • when a new worker has installed and one already controls the page, shows a
//    small "update" toast — one tap applies it and reloads once.
// Assets also refresh in the background (stale-while-revalidate in sw.js), so
// even a player who ignores the toast is at most one reload behind.

let toastShown = false;

export function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  window.addEventListener("load", async () => {
    // Was the page already controlled by a SW when it loaded? If not, this is a
    // first install and we must NOT reload when it claims the page.
    const hadController = !!navigator.serviceWorker.controller;

    let reg;
    try {
      reg = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
    } catch {
      return;
    }

    // Reload exactly once when a new worker takes control.
    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing || !hadController) return;
      refreshing = true;
      window.location.reload();
    });

    // A worker may already be waiting from a previous visit.
    if (reg.waiting && navigator.serviceWorker.controller) showUpdateToast(reg.waiting);

    // A worker that installs while this page is open.
    reg.addEventListener("updatefound", () => {
      const sw = reg.installing;
      if (!sw) return;
      sw.addEventListener("statechange", () => {
        if (sw.state === "installed" && navigator.serviceWorker.controller) {
          showUpdateToast(sw);
        }
      });
    });

    // Check now, and again each time the app is brought back to the foreground.
    const check = () => reg.update().catch(() => {});
    check();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") check();
    });
  });
}

function showUpdateToast(worker) {
  if (toastShown) return;
  toastShown = true;

  const toast = document.createElement("button");
  toast.type = "button";
  toast.className = "update-toast";
  toast.setAttribute("aria-live", "polite");
  toast.innerHTML = '<span aria-hidden="true">🔄</span> New version — tap to update';
  toast.addEventListener("click", () => {
    toast.disabled = true;
    toast.textContent = "Updating…";
    worker.postMessage({ type: "SKIP_WAITING" });
  });

  document.body.appendChild(toast);
}
