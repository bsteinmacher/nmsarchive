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

  function syncTheme() {
    const dark = Boolean(document.querySelector("[data-nms-theme='dark']"));
    document.documentElement.classList.toggle("dark", dark);
  }

  const themeWatch = new MutationObserver(syncTheme);
  themeWatch.observe(document.documentElement, {
    subtree: true,
    attributes: true,
    attributeFilter: ["data-nms-theme"],
    childList: true,
  });
  syncTheme();

  window.nmsArchive = {
    prepareScreenshot,
    setCookie(name, value, maxAge) {
      document.cookie = `${name}=${value}; path=/; max-age=${maxAge}`;
    },
  };
})();
