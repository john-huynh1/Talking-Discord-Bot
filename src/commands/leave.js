import { SlashCommandBuilder } from "discord.js";
import { getVoiceConnection } from "@discordjs/voice";

export const data = new SlashCommandBuilder()
  .setName("leave")
  .setDescription("Disconnect from the voice channel");

export async function execute(interaction) {
  const connection = getVoiceConnection(interaction.guildId);
  if (!connection) {
    await interaction.reply({
      content: "❌ Not in a voice channel.",
      ephemeral: true,
    });
    return;
  }
  connection.destroy();
  await interaction.reply("👋 Disconnected.");
}
