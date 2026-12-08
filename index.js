require("dotenv").config();

const fs = require("fs");

const { img_to_recipe_json, optimize_query_img } = require("./llm.js");
const { uploadRecipe } = require("./nextcloud.js");
const { getWikipediaImageBuffer } = require("./wikipedia.js");


const {} = require("./server.js")
return;
async function main() {
  let base64img = fs.readFileSync("./img2.png").toString("base64");

  console.log("Converting to recipe!");
  let recipe = await img_to_recipe_json([base64img]);

  let recipe_json =  JSON.parse(recipe);
  console.log(recipe_json.name);

  console.log("Finding image!");
  let jpgBuffer = await getWikipediaImageBuffer(recipe_json.name);
  if (jpgBuffer == null) {
    console.log("Trying different query.")
    const recipe_query = await optimize_query_img(recipe_json.name);
 
    jpgBuffer = await getWikipediaImageBuffer(recipe_query);
  }
  console.log("Uploading!");

  await uploadRecipe(recipe_json, jpgBuffer);
  console.log("Done");
}

main();
