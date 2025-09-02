import {
  joinVoiceChannel,
  createAudioPlayer,
  NoSubscriberBehavior,
  VoiceConnectionStatus,
  entersState,
} from "@discordjs/voice";
import { SlashCommandBuilder } from "discord.js";
import { startVoiceBridge } from "../voice/bridge.js";

export const data = new SlashCommandBuilder()
  .setName("join")
  .setDescription("Join your current voice channel and start listening");

export async function execute(interaction) {
  const channel = interaction.member?.voice?.channel;
  if (!channel) {
    await interaction.reply({
      content: "You're not in a voice channel.",
      ephemeral: true,
    });
    return;
  }

  await interaction.deferReply({ ephemeral: true });

  const connection = joinVoiceChannel({
    channelId: channel.id,
    guildId: channel.guild.id,
    adapterCreator: channel.guild.voiceAdapterCreator,
    selfDeaf: false,
    selfMute: false,
  });

  await entersState(connection, VoiceConnectionStatus.Ready, 15_000);

  const player = createAudioPlayer({
    behaviors: { noSubscriber: NoSubscriberBehavior.Pause },
  });
  connection.subscribe(player);

  startVoiceBridge({ connection, player, guildId: channel.guild.id });

  await interaction.editReply("✅ Joined and listening.");
}
