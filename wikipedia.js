async function getWikipediaImageBuffer(query, width = 800) {
  const headers = {
    "User-Agent": "RecipeNextcloudUploader/1.0 (https://github.com/Kartofi)",
  };

  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    query,
  )}&srlimit=1&format=json`;

  const searchRes = await fetch(searchUrl, { headers });
  const searchData = await searchRes.json();
  const title = searchData.query?.search?.[0]?.title;
  if (!title) return null;

  const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
    title.replaceAll(" ", "_"),
  )}`;

  const summaryRes = await fetch(summaryUrl, { headers });
  if (!summaryRes.ok) return null;
  const summary = await summaryRes.json();

  const imageUrl = summary.originalimage?.source || summary.thumbnail?.source;
  if (!imageUrl) return null;

  const imgRes = await fetch(imageUrl, { headers });
  if (!imgRes.ok) return null;

  return Buffer.from(await imgRes.arrayBuffer());
}

module.exports = { getWikipediaImageBuffer };
