import { ActivityType } from "discord.js";

export default {
  name: "clientReady",
  once: true,
  execute(client) {
    console.log(`✅ Logged in as ${client.user.tag} (${client.user.id})`);
    client.user.setActivity("with Gay Men", { type: ActivityType.Playing });
  },
};
