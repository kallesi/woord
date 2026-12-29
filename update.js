export async function update(button) {
  const message = (text) => (button.textContent = text);
  if (!navigator.onLine || !navigator.serviceWorker)
    return message("Connect to the internet to update");
  button.disabled = true;
  message("Checking for updates…");
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) throw Error();
    if (!reg.waiting && !reg.installing) await reg.update();
    const worker = reg.waiting || reg.installing;
    if (!worker) return message("App is up to date");
    message("Installing update…");
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error()), 90000);
      function check() {
        if (worker.state === "installed")
          worker.postMessage({ type: "SKIP_WAITING" });
        if (worker.state === "activated" || worker.state === "redundant") {
          clearTimeout(timeout);
          worker.state === "activated" ? resolve() : reject(Error());
        }
      }
      worker.addEventListener("statechange", check);
      check();
    });
    location.reload();
  } catch {
    message("Update failed · Tap to retry");
  } finally {
    button.disabled = false;
  }
}
