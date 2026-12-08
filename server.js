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
  if (
    req.body["recipe_json"] == undefined ||
    req.files == null ||
    req.files.cover == undefined ||
    !req.files.cover.mimetype.startsWith("image")
  ) {
    res.json({ error: "Wrong input data!" });
    return;
  }

  let cover_buffer = req.files.cover.data;
  let recipe_json;
  try {
    recipe_json = JSON.parse(req.body["recipe_json"]);
  } catch (e) {
    res.json({ error: "Wrong json recipe data!" });
    return;
  }

  try {
    await uploadRecipe(recipe_json, cover_buffer);
  } catch (e) {
    res.json({ error: "Failed uploading recipe to nextcloud server!" });
    return;
  }

  res.json({});
});

app.get("/search-img/:query", async (req, res) => {
  let query = req.params.query;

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
  let jpgBuffer;

  try {
    jpgBuffer = await getWikipediaImageBuffer(query);
  } catch (e) {
    res.json({ error: e.message });
    return;
  }

  res.type("image/jpeg");

  res.send(jpgBuffer);
});

app.post("/img-to-recipe", async (req, res) => {
  if (!req.files || req.files == null) {
    res.json({ error: "No images uploaded!" });
    return;
  }
  const uploaded = Object.values(req.files).flat();
  const buffers = uploaded.map((file) => file.data);

  try {
    let recipe_json = await img_to_recipe_json(buffers);

    res.json(recipe_json);
  } catch (e) {
    res.json({ error: e.message });
    return;
  }
});

app.listen(port, () => {
  console.log(`Recipe-nextcloud listening on port ${port}`);
});
