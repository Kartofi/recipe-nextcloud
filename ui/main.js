const form = document.getElementById("uploadForm");
const images_input = document.getElementById("recipe-images");
const dropzone = document.getElementById("dropzone");
const selected_files = document.getElementById("selected-files");
const extract_button = document.getElementById("extract-button");
const status_text = document.getElementById("status-text");

const test_viewer = document.getElementById("test-viewer");
const viewer = new RecipeViewer();

const editor_card = document.getElementById("editor-card");
const editor_fields = document.getElementById("editor-fields");
const editor_empty = document.getElementById("editor-empty");

const cover_query_input = document.getElementById("recipe-cover-query");
const cover_search_button = document.getElementById("recipe-cover-search");
const cover_status_text = document.getElementById("recipe-cover-status");
const cover_file_input = document.getElementById("recipe-cover-file");
const cover_preview = document.getElementById("recipe-cover-preview");
const cover_preview_container = document.getElementById(
  "recipe-cover-preview-container",
);
const cover_clear_button = document.getElementById("recipe-cover-clear");
const use_ai_checkbox = document.getElementById("recipe-cover-use-ai");

const nextcloud_button = document.getElementById("recipe-upload-button");
const nextcloud_status_text = document.getElementById("recipe-upload-status");

const STATUS_DEFAULT = "Изберете снимки, за да започнете.";

let cover_blob = null;
let cover_preview_url = null;
let selected_preview_urls = [];
let is_extracting = false;

const test_recipe = {
  "@context": "https://schema.org",
  "@type": "Recipe",
  name: "German Lebkuchen",
  description:
    "Класически немски меденки (Lebkuchen) с мед, ядки, канела, карамфил и бакпулвер, ароматизирани с ром и кандирани цитрусови кори. Пекат се на намазнена тава за около 20 минути.",
  recipeCategory: "Десерт",
  keywords:
    "Lebkuchen, меденки, немски десерт, мед, канела, коледни сладки",
  prepTime: "PT20M",
  cookTime: "PT20M",
  totalTime: "PT40M",
  recipeYield: 24,
  recipeIngredient: [
    "2 яйца",
    "1 чаша захар",
    "1/2 чаша мед",
    "1 чаша настъргани ядки (лешници)",
    "3 чаши брашно",
    "1 чаена лъжичка канела",
    "1 чаена лъжичка карамфил",
    "1/2 чаена лъжичка бахар",
    "1/2 чаена лъжичка сода",
    "1 чаша кандирани портокалови и лимонови кори – нарязани",
    "1/3 чаша ром",
    "1/4 чаша шортенинг или олио",
  ],
  recipeInstructions: [
    "Разбийте заедно яйцата и захарта.",
    "Добавете меда.",
    "Добавете ядките.",
    "Пресейте сухите съставки и ги добавете.",
    "Добавете кандираните кори и разбъркайте добре.",
    "Залейте рома върху цялата смес и разбъркайте още веднъж.",
    "Печете на намазнена тава при 350°F (175°C) за 20 минути.",
  ],
  tool: [
    "Купа за смесване",
    "Бъркалка",
    "Сито",
    "Намазнена тава за печене",
    "Фурна",
  ],
  nutrition: {
    "@type": "NutritionInformation",
    calories: "180 kcal",
    fatContent: "5 g",
    carbohydrateContent: "30 g",
    proteinContent: "3 g",
  },
};

function setStatus(element, message, tone = "info") {
  element.textContent = message;

  if (message) {
    element.dataset.tone = tone;
  } else {
    delete element.dataset.tone;
  }
}

function errorMessage(error) {
  if (error instanceof TypeError) {
    return "мрежова грешка — проверете дали сървърът работи.";
  }
  return error instanceof Error ? error.message : String(error);
}

function setEditorEnabled(enabled) {
  editor_fields.disabled = !enabled;
  editor_empty.hidden = enabled;
  editor_card.classList.toggle("is-ready", enabled);
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function revokeSelectedPreviewUrls() {
  for (const url of selected_preview_urls) {
    URL.revokeObjectURL(url);
  }
  selected_preview_urls = [];
}

function applyImageFiles(files) {
  const transfer = new DataTransfer();
  for (const file of files) {
    transfer.items.add(file);
  }
  images_input.files = transfer.files;
  renderSelectedFiles();
}

function removeImageAt(index) {
  const files = Array.from(images_input.files ?? []).filter(
    (_, file_index) => file_index !== index,
  );
  applyImageFiles(files);
}

function removeAllImages() {
  applyImageFiles([]);
}

function renderSelectedFiles() {
  const files = Array.from(images_input.files ?? []);

  revokeSelectedPreviewUrls();
  selected_files.replaceChildren();
  selected_files.hidden = files.length === 0;
  extract_button.disabled = is_extracting || files.length === 0;

  if (files.length === 0) {
    setStatus(status_text, STATUS_DEFAULT, "info");
    return;
  }

  const header = document.createElement("div");
  header.className = "previews-header";

  const title = document.createElement("span");
  title.className = "previews-title";
  title.textContent =
    files.length === 1
      ? "1 избрана снимка"
      : `Избрани снимки (${files.length})`;
  header.appendChild(title);

  if (files.length > 1) {
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "previews-clear";
    clear.textContent = "Премахни всички";
    clear.addEventListener("click", removeAllImages);
    header.appendChild(clear);
  }

  selected_files.appendChild(header);

  const grid = document.createElement("div");
  grid.className = "previews-grid";

  files.forEach((file, index) => {
    const item = document.createElement("figure");
    item.className = "file-preview";

    const preview_url = URL.createObjectURL(file);
    selected_preview_urls.push(preview_url);

    const image = document.createElement("img");
    image.src = preview_url;
    image.alt = `Преглед на ${file.name}`;

    const caption = document.createElement("figcaption");

    const name = document.createElement("span");
    name.className = "file-preview-name";
    name.textContent = file.name;
    name.title = file.name;

    const size = document.createElement("span");
    size.className = "file-preview-size";
    size.textContent = formatFileSize(file.size);

    caption.append(name, size);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "file-preview-remove";
    remove.title = "Премахни снимката";
    remove.setAttribute("aria-label", `Премахни ${file.name}`);
    remove.textContent = "×";
    remove.addEventListener("click", () => removeImageAt(index));

    item.append(image, caption, remove);
    grid.appendChild(item);
  });

  selected_files.appendChild(grid);

  setStatus(
    status_text,
    files.length === 1
      ? "Избрана е 1 снимка. Натиснете „Извлечи рецепта“."
      : `Избрани са ${files.length} снимки. Натиснете „Извлечи рецепта“.`,
    "info",
  );
}

function setImagesFromFileList(fileList) {
  const files = Array.from(fileList ?? []);
  const images = files.filter((file) => file.type.startsWith("image/"));
  const skipped = images.length !== files.length;

  if (images.length === 0) {
    setStatus(status_text, "Могат да се качват само изображения.", "error");
    return;
  }

  applyImageFiles(images);

  if (skipped) {
    setStatus(
      status_text,
      "Някои файлове бяха пропуснати, защото не са изображения.",
      "error",
    );
  }
}

function setCover(blob, message = "", tone = blob ? "success" : "info") {
  if (cover_preview_url != null) {
    URL.revokeObjectURL(cover_preview_url);
  }

  cover_blob = blob;
  cover_preview_url = null;

  if (blob == null) {
    cover_preview.hidden = true;
    cover_preview.removeAttribute("src");
  } else {
    cover_preview_url = URL.createObjectURL(blob);
    cover_preview.src = cover_preview_url;
    cover_preview.hidden = false;
  }

  cover_preview_container.classList.toggle("has-image", blob != null);
  cover_clear_button.hidden = blob == null;
  setStatus(cover_status_text, message, tone);
}

function loadRecipe(recipe) {
  if (recipe == null) return;

  viewer.load(recipe);
  setEditorEnabled(true);
  cover_query_input.value = recipe.name ?? "";
  cover_file_input.value = "";
  setCover(null);
  setStatus(
    status_text,
    "Готово! Рецептата е извлечена — проверете данните по-долу.",
    "success",
  );

  requestAnimationFrame(() => {
    editor_card.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

// ---------------------------------------------------------------------------
// Upload images and extract a recipe
// ---------------------------------------------------------------------------

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (images_input.files == null || images_input.files.length === 0) {
    setStatus(status_text, "Първо изберете поне една снимка.", "error");
    return;
  }

  const formData = new FormData(form);

  is_extracting = true;
  extract_button.disabled = true;
  setStatus(
    status_text,
    "Извличане на рецепта… Това може да отнеме няколко секунди.",
    "loading",
  );

  try {
    const response = await fetch(form.action, {
      method: form.method,
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`неуспешна заявка (HTTP ${response.status})`);
    }

    const recipe = await response.json();
    if (recipe.error) {
      throw new Error(recipe.error);
    }

    loadRecipe(recipe);
  } catch (error) {
    console.error("Upload failed:", error);
    setStatus(status_text, "Грешка: " + errorMessage(error), "error");
  } finally {
    is_extracting = false;
    extract_button.disabled = !(images_input.files?.length > 0);
  }
});

images_input.addEventListener("change", renderSelectedFiles);

dropzone.addEventListener("dragenter", (event) => {
  event.preventDefault();
  dropzone.classList.add("dragover");
});

dropzone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropzone.classList.add("dragover");
});

dropzone.addEventListener("dragleave", (event) => {
  if (!dropzone.contains(event.relatedTarget)) {
    dropzone.classList.remove("dragover");
  }
});

dropzone.addEventListener("drop", (event) => {
  event.preventDefault();
  dropzone.classList.remove("dragover");

  if (event.dataTransfer?.files?.length) {
    setImagesFromFileList(event.dataTransfer.files);
  }
});

// Dropping files outside the dropzone should not navigate away from the app.
function isFileDrag(event) {
  return Array.from(event.dataTransfer?.types ?? []).includes("Files");
}

window.addEventListener("dragover", (event) => {
  if (isFileDrag(event)) event.preventDefault();
});

window.addEventListener("drop", (event) => {
  if (isFileDrag(event)) event.preventDefault();
});

test_viewer.addEventListener("click", () => {
  loadRecipe(test_recipe);
  setStatus(
    status_text,
    "Заредена е тестова рецепта. Може да я редактирате и качите.",
    "info",
  );
});

// ---------------------------------------------------------------------------
// Cover image
// ---------------------------------------------------------------------------

cover_search_button.addEventListener("click", async () => {
  const query = cover_query_input.value.trim();
  if (query === "") {
    setStatus(cover_status_text, "Първо въведете дума за търсене.", "error");
    cover_query_input.focus();
    return;
  }

  cover_search_button.disabled = true;
  setStatus(cover_status_text, "Търсене на изображение…", "loading");

  try {
    const response = await fetch(
      "/search-img/" +
        (use_ai_checkbox.checked ? "yes" : "no") +
        "/" +
        encodeURIComponent(query),
    );
    const content_type = response.headers.get("content-type") ?? "";

    if (!response.ok || !content_type.startsWith("image/")) {
      let message = "не е намерено изображение";
      try {
        const data = await response.json();
        if (data.error) message = data.error;
      } catch {}
      throw new Error(message);
    }

    const blob = await response.blob();
    setCover(blob, `Намерено е изображение за „${query}“.`, "success");
  } catch (error) {
    console.error("Image search failed:", error);
    setStatus(cover_status_text, "Грешка: " + errorMessage(error), "error");
  } finally {
    cover_search_button.disabled = false;
  }
});

cover_query_input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    cover_search_button.click();
  }
});

cover_file_input.addEventListener("change", () => {
  const file = cover_file_input.files?.[0];
  if (file == null) return;

  if (!file.type.startsWith("image/")) {
    setStatus(cover_status_text, "Избраният файл не е изображение.", "error");
    cover_file_input.value = "";
    return;
  }

  setCover(file, `Използва се „${file.name}“.`, "success");
});

cover_clear_button.addEventListener("click", () => {
  cover_file_input.value = "";
  setCover(null, "Изображението е премахнато.", "info");
});

// ---------------------------------------------------------------------------
// Upload the recipe to Nextcloud
// ---------------------------------------------------------------------------

nextcloud_button.addEventListener("click", async () => {
  const recipe = viewer.getRecipe();

  if (recipe == null) {
    setStatus(
      nextcloud_status_text,
      "Първо заредете или извлечете рецепта.",
      "error",
    );
    return;
  }

  if (!recipe.name || recipe.name.trim() === "") {
    setStatus(nextcloud_status_text, "Рецептата трябва да има име.", "error");
    document.getElementById("recipe-viewer-name").focus();
    return;
  }

  recipe.name = recipe.name.trim();
  document.getElementById("recipe-viewer-name").value = recipe.name;

  nextcloud_button.disabled = true;
  setStatus(nextcloud_status_text, "Качване в Nextcloud…", "loading");

  try {
    const formData = new FormData();
    formData.append("recipe_json", JSON.stringify(recipe));
    if (cover_blob != null) {
      formData.append("cover", cover_blob, "cover.jpg");
    }

    const response = await fetch("/upload-recipe", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`неуспешна заявка (HTTP ${response.status})`);
    }

    const data = await response.json();
    if (data.error) {
      throw new Error(data.error);
    }

    setStatus(
      nextcloud_status_text,
      "Готово! Рецептата е качена в Nextcloud.",
      "success",
    );
  } catch (error) {
    console.error("Upload to Nextcloud failed:", error);
    setStatus(
      nextcloud_status_text,
      "Грешка: " + errorMessage(error),
      "error",
    );
  } finally {
    nextcloud_button.disabled = false;
  }
});

// ---------------------------------------------------------------------------
// Reset the page when it is restored from the back-forward cache
// ---------------------------------------------------------------------------

window.addEventListener("pageshow", () => {
  form.reset();
  viewer.clear();
  setEditorEnabled(false);
  setCover(null);
  cover_query_input.value = "";
  cover_file_input.value = "";
  renderSelectedFiles();
  setStatus(status_text, STATUS_DEFAULT, "info");
  setStatus(cover_status_text, "", "info");
  setStatus(nextcloud_status_text, "", "info");
});
