import { produceEpisode } from "@/lib/director";
import { Studio } from "@/components/Studio";

export const dynamic = "force-dynamic";

export default function Page() {
  const rundown = produceEpisode();
  return <Studio rundown={rundown} />;
}
