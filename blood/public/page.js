(() => {
  const SCREENSHOT_MAX_BYTES = 1_048_576;
  const SOURCE_MAX_BYTES = 8 * 1024 * 1024;

  function canvasToWebp(canvas, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Não foi possível converter a imagem."));
            return;
          }
          resolve(blob);
        },
        "image/webp",
        quality,
      );
    });
  }

  async function prepareScreenshot(file) {
    if (!file.type.startsWith("image/") && file.type !== "") {
      throw new Error("Escolha um arquivo de imagem.");
    }
    if (file.size > SOURCE_MAX_BYTES) {
      throw new Error("A imagem original é grande demais. Escolha outra com até 8 MB.");
    }
    if (file.type === "image/webp" && file.size <= SCREENSHOT_MAX_BYTES) {
      return file;
    }

    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    let width = bitmap.width;
    let height = bitmap.height;
    let quality = 0.9;

    try {
      for (let attempt = 0; attempt < 8; attempt++) {
        canvas.width = Math.max(1, Math.round(width));
        canvas.height = Math.max(1, Math.round(height));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          throw new Error("Não foi possível converter a imagem.");
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const blob = await canvasToWebp(canvas, quality);
        if (blob.size <= SCREENSHOT_MAX_BYTES) return blob;
        quality = Math.max(0.5, quality - 0.1);
        width *= 0.8;
        height *= 0.8;
      }
    } finally {
      bitmap.close();
    }

    throw new Error("Não deu para ficar abaixo de 1 MB. Escolha uma imagem menor.");
  }

  function isDirty() {
    return Boolean(document.querySelector("[data-nms-dirty='true']"));
  }

  window.addEventListener("beforeunload", (event) => {
    if (!isDirty()) return;
    event.preventDefault();
    event.returnValue = "";
  });

  function storedTheme() {
    try {
      const value = localStorage.getItem("theme");
      if (value === "light" || value === "dark") return value;
    } catch (_err) {}
    return "dark";
  }

  function applyTheme(theme) {
    const next = theme === "light" ? "light" : "dark";
    if (document.documentElement.getAttribute("data-theme") !== next) {
      document.documentElement.setAttribute("data-theme", next);
    }
    const dark = next === "dark";
    if (document.documentElement.classList.contains("dark") !== dark) {
      document.documentElement.classList.toggle("dark", dark);
    }
  }

  function syncTheme() {
    const attr = document.documentElement.getAttribute("data-theme");
    applyTheme(attr === "light" || attr === "dark" ? attr : storedTheme());
  }

  applyTheme(storedTheme());

  const themeWatch = new MutationObserver(syncTheme);
  themeWatch.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  function setCookie(name, value, maxAge) {
    document.cookie = `${name}=${value}; path=/; max-age=${maxAge}`;
  }

  function syncSidebarCookie() {
    const node = document.querySelector("[data-nms-sidebar]");
    if (!node) return;
    const open = node.getAttribute("data-nms-sidebar") !== "false";
    setCookie("sidebar_state", open ? "true" : "false", 604800);
  }

  function syncViewCookie() {
    const node = document.querySelector("[data-nms-view]");
    if (!node) return;
    const view = node.getAttribute("data-nms-view") === "table" ? "table" : "grid";
    setCookie("nmsarchive-view", view, 31536000);
  }

  function syncLocaleCookie() {
    const node = document.querySelector("[data-nms-locale]");
    if (!node) return;
    const locale = node.getAttribute("data-nms-locale") || "pt-BR";
    setCookie("locale", locale, 31536000);
  }

  const sidebarWatch = new MutationObserver(syncSidebarCookie);
  sidebarWatch.observe(document.documentElement, {
    subtree: true,
    attributes: true,
    attributeFilter: ["data-nms-sidebar"],
    childList: true,
  });
  window.addEventListener("load", syncSidebarCookie);
  syncSidebarCookie();

  const viewWatch = new MutationObserver(syncViewCookie);
  viewWatch.observe(document.documentElement, {
    subtree: true,
    attributes: true,
    attributeFilter: ["data-nms-view"],
    childList: true,
  });
  window.addEventListener("load", syncViewCookie);
  syncViewCookie();

  const localeWatch = new MutationObserver(syncLocaleCookie);
  localeWatch.observe(document.documentElement, {
    subtree: true,
    attributes: true,
    attributeFilter: ["data-nms-locale"],
    childList: true,
  });
  window.addEventListener("load", syncLocaleCookie);
  syncLocaleCookie();

  async function convertScreenshotIfAsked() {
    const flag = document.documentElement.getAttribute("data-nms-shot-convert");
    if (flag !== "1") return;
    document.documentElement.setAttribute("data-nms-shot-convert", "busy");
    const input = document.querySelector("input[data-nms-screenshot]");
    const file = input && input.files && input.files[0];
    try {
      if (!file) throw new Error("Falha ao enviar a foto.");
      const blob = await prepareScreenshot(file);
      const url = URL.createObjectURL(blob);
      localStorage.setItem("nmsarchive-shot", url);
    } catch (err) {
      const text = err instanceof Error ? err.message : "Falha ao enviar a foto.";
      localStorage.setItem("nmsarchive-shot", `error:${text}`);
    }
  }

  const shotWatch = new MutationObserver(() => {
    void convertScreenshotIfAsked();
  });
  shotWatch.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-nms-shot-convert"],
  });

  // O blood-web desenha o miolo do sheet dentro de .bw-dialog__body.
  // closedby precisa ir no <dialog> para o clique no overlay fechar.
  function armSheets() {
    document.querySelectorAll("dialog.nms-sheet").forEach((dialog) => {
      if (dialog.getAttribute("closedby") !== "any") {
        dialog.setAttribute("closedby", "any");
      }
    });
  }

  document.addEventListener("click", (event) => {
    const dialog = event.target;
    if (!(dialog instanceof HTMLDialogElement)) return;
    if (!dialog.classList.contains("nms-sheet") || !dialog.open) return;
    dialog.close();
  });

  const sheetWatch = new MutationObserver(armSheets);
  sheetWatch.observe(document.documentElement, {
    subtree: true,
    childList: true,
  });
  window.addEventListener("load", armSheets);
  armSheets();

  window.nmsArchive = {
    prepareScreenshot,
    setCookie,
  };
})();
