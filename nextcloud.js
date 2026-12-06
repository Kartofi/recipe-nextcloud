const { createClient } = require("webdav");
const sharp = require("sharp");

const client = createClient(
  process.env.NEXTCLOUD_URL +
    "remote.php/dav/files/" +
    process.env.NEXTCLOUD_NAME,
  {
    username: process.env.NEXTCLOUD_NAME,
    password: process.env.NEXTCLOUD_PASS,
  },
);

async function uploadRecipe(recipe, jpgBuff) {
  const files = await client.getDirectoryContents(
    process.env.NEXTCLOUD_BASE_PATH,
  );

  // Create dir
  let path = process.env.NEXTCLOUD_BASE_PATH + "/" + recipe.name;
  await client.createDirectory(path);

  // Upload files

  await client.putFileContents(path + "/recipe.json", JSON.stringify(recipe));

  if (jpgBuff == null) return;
  // Convert img to thumb and thumb16
  const [thumbBuff, thumb16Buff] = await Promise.all([
    sharp(jpgBuff).resize(250, 250, { fit: "cover" }).jpeg().toBuffer(),
    sharp(jpgBuff).resize(16, 16, { fit: "cover" }).jpeg().toBuffer(),
  ]);

  await client.putFileContents(path + "/full.jpg", jpgBuff);
  await client.putFileContents(path + "/thumb.jpg", thumbBuff);
  await client.putFileContents(path + "/thumb16.jpg", thumb16Buff);
}
module.exports = { uploadRecipe };
