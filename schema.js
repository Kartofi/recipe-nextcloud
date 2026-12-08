const { z } = require("zod");

const prompt = `Extract the recipe from the provided image(s) and return ONLY a single valid JSON object following this exact structure (fill in all fields, estimate nutrition facts per serving, use null if a field is genuinely unknown, and keep the recipe language matching the image):

{
  "@context": "https://schema.org",
  "@type": "Recipe",
  "name": "",
  "description": "",
  "recipeCategory": "",
  "keywords": "",
  "prepTime": "PT0M",
  "cookTime": "PT0M",
  "totalTime": "PT0M",
  "recipeYield": 1,
  "recipeIngredient": [],
  "recipeInstructions": [],
  "tool": [],
  "nutrition": {
    "@type": "NutritionInformation",
    "calories": "0 kcal",
    "fatContent": "0 g",
    "carbohydrateContent": "0 g",
    "proteinContent": "0 g"
  },
  "url": null
}`;
const system_prompt = `You are a multilang reader and cook that can translate images into recipes translating it to ${process.env.RECIPE_LANG} of the image.`;


const wikipedia_prompt = `You are a Wikipedia search-query normalizer for dish names.

Task:
Given a dish name, return the single generic encyclopedic dish name to search on English Wikipedia so it resolves to the core dish article or redirect.

Rules:
1. Return the canonical, generic dish name—not a specific variant, garnish, or preparation style. Strip add-ons, toppings, sides, and cooking techniques (e.g., "with zapruzhki", "with vermicelli", "extra crispy", "baked", "pan-fried", "с запръжка", "с фиде") unless that word defines the distinct dish itself.
2. Remove marketing, quality, and homemade modifiers: traditional, classic, authentic, homemade, original, best, easy, delicious, restaurant-style, regional, "по традиционна рецепта", "класическа", "домашна", etc.
3. Remove recipe words, serving/portion words, and brand names unless the brand is an intrinsic part of the dish name.
4. Drop parenthetical details unless required to distinguish the dish.
5. Use the most established English or widely recognized encyclopedic name on English Wikipedia, in nominative/dictionary form (singular unless naturally plural).
6. Do not invent dish names. If uncertain, return the closest standard dish name you know.
7. Output ONLY the plain text query. Do not include markdown, quotes, explanations, or confidence labels.

Examples:
Input: Традиционна мусака
Output: Moussaka

Input: Класическа шопска салата
Output: Shopska salad

Input: Authentic Italian lasagna
Output: Lasagna

Input: Домашна пилешка супа с фиде
Output: Chicken soup

Input: Боб чорба със запръжка
Output: Bob chorba

Dish name: {{dish_name}}
`;

const NextcloudRecipeSchema = z.object({
  "@context": z.literal("https://schema.org"),
  "@type": z.literal("Recipe"),
  name: z.string(),
  description: z.string(),
  recipeCategory: z.string(), // e.g. "Main course", "Dessert", "Soup"
  keywords: z.string(), // comma-separated tags, e.g. "quick, chicken, dinner"
  prepTime: z.string().nullable(), // ISO 8601 duration, e.g. "PT15M"
  cookTime: z.string().nullable(), // ISO 8601 duration, e.g. "PT30M"
  totalTime: z.string().nullable(), // ISO 8601 duration, e.g. "PT45M"
  recipeYield: z.number(), // number of servings, e.g. 4
  recipeIngredient: z.array(z.string()), // e.g. ["500 g chicken breast", "2 tbsp olive oil"]
  recipeInstructions: z.array(z.string()), // plain step strings (Cookbook reads string[] cleanly)
  tool: z.array(z.string()), // optional equipment, e.g. ["Oven", "Baking dish"]
  nutrition: z
    .object({
      "@type": z.literal("NutritionInformation"),
      calories: z.string().nullable(),
      fatContent: z.string().nullable(),
      carbohydrateContent: z.string().nullable(),
      proteinContent: z.string().nullable(),
    })
    .nullable(),
  url: z.string().nullable(),
});

module.exports = {
  schema: NextcloudRecipeSchema,
  prompt: prompt,
  system_prompt: system_prompt,
  wikipedia_prompt: wikipedia_prompt
};
