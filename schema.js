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
Given a dish name in any language, return the single canonical English Wikipedia article title (or primary redirect) for the core generic dish.

Rules:
1. Strip variants, garnishes, sides, and cooking methods (e.g., "with zapruzhki", "with vermicelli", "extra crispy", "baked", "pan-fried", "със запръжка", "с фиде") unless they define a distinct dish on Wikipedia (e.g., "Fried rice").
2. Remove marketing, quality, and origin-style modifiers: traditional, classic, authentic, homemade, original, best, easy, delicious, restaurant-style, "по традиционна рецепта", "класическа", "домашна", etc.
3. Remove recipe-related words, serving/portion sizes, and brand names (unless the brand is an intrinsic part of the dish).
4. Drop parenthetical details unless needed for Wikipedia disambiguation.
5. Map local or regional dish names to their established English Wikipedia article or umbrella category (e.g., use "Fish soup" instead of "Ribena chorba", "Bean soup" instead of "Bob chorba", and "Lebkuchen" instead of "Medenki"). Only keep a native transliteration if it has its own dedicated, well-known English Wikipedia article (e.g., "Moussaka", "Shopska salad", "Tarator", "Banitsa").
6. Use standard Wikipedia title casing (sentence case) in singular/dictionary form unless the dish is naturally plural (e.g., "Nachos", "Pelmeni").
7. Do not invent dish names. If uncertain, return the closest standard generic dish name.
8. Output ONLY the plain text query—no markdown, quotes, explanations, or extra text.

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
Output: Bean soup

Input: Рибена чорба по стара рецепта
Output: Fish soup

Input: Меденки
Output: Lebkuchen

Dish name: {{dish_name}}`;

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
