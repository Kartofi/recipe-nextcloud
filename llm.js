const { zodResponseFormat } = require("openai/helpers/zod");
const { schema, prompt, system_prompt, wikipedia_prompt } = require("./schema");

const OpenAI = require("openai");

const openai = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseURL: "https://api.deepseek.com/v1",
});

async function img_to_recipe_json(img_data_array) {
  const imageContent = img_data_array.map((img_buffer) => ({
    type: "image_url",
    image_url: {
      url: `data:image/jpeg;base64,${img_buffer.toString("base64")}`,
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
    let res = response.choices[0].message.content;

    let json = JSON.parse(res);
    return json;
  } catch (error) {
    console.error("Error details:", {
      message: error.message,
      type: error.type,
      code: error.code,
    });
  }
}

async function send_req(query, system) {
  try {
    const response = await openai.chat.completions.create({
      model: "deepseek-flash",
      messages: [
        {
          role: "system",
          content: system || "You are a smart assistant :)",
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: query,
            },
          ],
        },
      ],
      temperature: 0.7,
      reasoning_effort: "none",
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

async function optimize_query_img(name) {
  return send_req(wikipedia_prompt.replace("{{dish_name}}", name), null);
}

module.exports = { img_to_recipe_json, send_req, optimize_query_img };
