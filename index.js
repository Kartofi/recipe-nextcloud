require("dotenv").config();

const fs = require("fs");
const sharp = require("sharp");

const { img_to_recipe_json, recipe_to_svg } = require("./llm.js");
const { uploadRecipe } = require("./nextcloud.js");
const { getWikipediaImageBuffer } = require("./wikipedia.js");

async function main() {
  let base64img = fs.readFileSync("./img.png").toString("base64");

  console.log("Converting to recipe!");
  let recipe = await img_to_recipe_json([base64img]);

  let recipe_json = await JSON.parse(recipe);
console.log(recipe_json.name)
  console.log("Finding image!");
  const jpgBuffer = await getWikipediaImageBuffer(recipe_json.name);
  
  console.log("Uploading!");

  await uploadRecipe(recipe_json, jpgBuffer);
  console.log("Done");
}

main();
