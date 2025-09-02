import "dotenv/config";
import { Client, GatewayIntentBits, Collection } from "discord.js";
import { readdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath, pathToFileURL } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Create client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates, // required to see whos in voice channels
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.commands = new Collection();

// ---- Load commands (ESM + Windows-safe)
const commandsPath = join(__dirname, "commands");
for (const file of readdirSync(commandsPath).filter((f) => f.endsWith(".js"))) {
  const modUrl = pathToFileURL(join(commandsPath, file)).href;
  const cmd = await import(modUrl);
  if ("data" in cmd && "execute" in cmd) {
    client.commands.set(cmd.data.name, cmd);
  } else {
    console.warn(`[WARN] Command ${file} missing "data" or "execute".`);
  }
}

// ---- Load events (ESM + Windows-safe)
const eventsPath = join(__dirname, "events");
for (const file of readdirSync(eventsPath).filter((f) => f.endsWith(".js"))) {
  const modUrl = pathToFileURL(join(eventsPath, file)).href;
  const eventModule = await import(modUrl);
  const event = eventModule.default;
  if (!event?.name || !event?.execute) {
    console.warn(`[WARN] Event ${file} missing name/execute`);
    continue;
  }
  if (event.once)
    client.once(event.name, (...args) => event.execute(...args, client));
  else client.on(event.name, (...args) => event.execute(...args, client));
}

client.login(process.env.DISCORD_TOKEN);
