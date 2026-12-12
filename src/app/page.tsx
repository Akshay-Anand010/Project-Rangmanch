import { produceEpisode } from "@/lib/director";
import { loadAudioDurations } from "@/lib/audioDurations";
import { Newsroom } from "@/components/Newsroom";

export const dynamic = "force-dynamic";

export default function Page() {
  const rundown = produceEpisode(new Date(), loadAudioDurations());
  return <Newsroom rundown={rundown} />;
}
