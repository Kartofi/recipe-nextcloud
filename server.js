const express = require("express");
const fileUpload = require("express-fileupload");

const { img_to_recipe_json, optimize_query_img } = require("./llm.js");
const { getWikipediaImageBuffer } = require("./wikipedia.js");
const { uploadRecipe } = require("./nextcloud.js");

const app = express();
const port = 3000;

app.use(express.static("ui"));
app.use(fileUpload());

// Cache name so you don't spam llm API when getting img
let cache = {};

app.post("/upload-recipe", async (req, res) => {
  if (req.body["recipe_json"] == undefined) {
    res.json({ error: "Невалидни данни за рецептата." });
    return;
  }

  let cover_buffer = null;

  if (req.files != null && req.files.cover != null) {
    cover_buffer = req.files.cover.data;
  }

  let recipe_json;
  try {
    recipe_json = JSON.parse(req.body["recipe_json"]);
  } catch (e) {
    res.json({ error: "Невалиден JSON формат на рецептата!" });
    return;
  }

  try {
    await uploadRecipe(recipe_json, cover_buffer);
  } catch (e) {
    res.json({
      error: `Неуспешно качване в Nextcloud! ${e.message}`,
    });
    return;
  }

  res.json({});
});

app.get("/search-img/:use_ai/:query", async (req, res) => {
  let query = req.params.query;
  let use_ai = req.params.use_ai;

  if (use_ai == "yes") {
    if (cache[query] != undefined) {
      query = cache[query];
    } else {
      try {
        let new_query = await optimize_query_img(query);
        cache[query] = new_query;

        query = new_query;
      } catch (e) {
        res.json({ error: e.message });
        return;
      }
    }
  }

  let jpgBuffer;

  try {
    jpgBuffer = await getWikipediaImageBuffer(query);
    if (jpgBuffer == null) {
      throw Error("Не е намерено изображение!");
    }
  } catch (e) {
    res.json({ error: e.message });
    return;
  }

  res.type("image/jpeg");

  res.send(jpgBuffer);
});

app.post("/img-to-recipe", async (req, res) => {
  if (!req.files || req.files == null) {
    res.json({ error: "Няма качени снимки!" });
    return;
  }
  const uploaded = Object.values(req.files).flat();
  const buffers = uploaded.map((file) => file.data);

  try {
    let recipe_json = await img_to_recipe_json(buffers);

    if (recipe_json == null) {
      throw new Error("Неуспешно извличане на рецептата. Опитайте отново.");
    }

    res.json(recipe_json);
  } catch (e) {
    res.json({ error: e.message });
    return;
  }
});

app.listen(port, () => {
  console.log(`Recipe-nextcloud listening on port ${port}`);
});
