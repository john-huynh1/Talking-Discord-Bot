import "dotenv/config";
import { REST, Routes } from "discord.js";
import { readdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath, pathToFileURL } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const commands = [];
const commandsPath = join(__dirname, "commands");

for (const file of readdirSync(commandsPath).filter((f) => f.endsWith(".js"))) {
  const modUrl = pathToFileURL(join(commandsPath, file)).href;
  const cmd = await import(modUrl);
  if ("data" in cmd) commands.push(cmd.data.toJSON());
}

const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    await rest.put(
      Routes.applicationGuildCommands(
        process.env.CLIENT_ID,
        process.env.DEV_GUILD_ID
      ),
      { body: commands }
    );
    console.log(
      `✅ Registered ${commands.length} command(s) to guild ${process.env.DEV_GUILD_ID}`
    );
  } catch (err) {
    console.error("Failed to deploy commands:", err);
  }
})();
