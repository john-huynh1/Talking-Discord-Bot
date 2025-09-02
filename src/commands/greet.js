import { SlashCommandBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
  .setName("greet")
  .setDescription("greet another user")
  .addUserOption((option) =>
    option.setName("target").setDescription("Who to greet").setRequired(true)
  );
export async function execute(interaction) {
  const user = interaction.options.getUser("target");
  await interaction.reply(
    `${interaction.user.username} says Hello ${interaction.user.username}`
  );
}
