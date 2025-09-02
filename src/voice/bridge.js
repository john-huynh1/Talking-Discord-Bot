import { EndBehaviorType } from "@discordjs/voice";
import { createOpusDecoderStream } from "./decode.js";
import { handleUtterance } from "./pipeline.js";

export function startVoiceBridge({ connection, player, guildId }) {
  const receiver = connection.receiver;

  receiver.speaking.on("start", (userId) => {
    console.log(`🎙️ User ${userId} started talking`);
    const opusStream = receiver.subscribe(userId, {
      end: { behavior: EndBehaviorType.AfterSilence, duration: 1000 },
    });

    const pcmStream = createOpusDecoderStream();
    opusStream.pipe(pcmStream);

    const chunks = [];
    pcmStream.on("data", (d) => chunks.push(d));
    pcmStream.on("end", async () => {
      const pcmBuffer = Buffer.concat(chunks);
      const resource = await handleUtterance({ pcmBuffer, guildId, userId });
      if (resource) {
        player.play(resource);
      }
    });
  });
}
