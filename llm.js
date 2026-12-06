const { zodResponseFormat } = require("openai/helpers/zod");
const { schema, prompt, system_prompt, system_svg } = require("./schema");

const OpenAI = require("openai");

const openai = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseURL: "https://api.deepseek.com/v1",
});

async function img_to_recipe_json(img_data_array) {
  const imageContent = img_data_array.map((img_data) => ({
    type: "image_url",
    image_url: {
      url: `data:image/jpeg;base64,${img_data}`,
    },
  }));

  try {
    const response = await openai.chat.completions.create({
      model: "deepseek-flash",
      messages: [
        {
          role: "system",
          content: system_prompt,
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: prompt,
            },
            ...imageContent,
          ],
        },
      ],
      temperature: 0.7,
      reasoning_effort: "none",
      response_format: zodResponseFormat(schema, "recipe_format"),
    });
    return response.choices[0].message.content;
  } catch (error) {
    console.error("Error details:", {
      message: error.message,
      type: error.type,
      code: error.code,
    });
  }
}


module.exports = { img_to_recipe_json  };
