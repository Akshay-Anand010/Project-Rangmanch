import { headers } from "next/headers";
import { getIdentity } from "../../cursor/identity";
import { BroadcastShell } from "./BroadcastShell";

export async function Chrome({ children }: { children: React.ReactNode }) {
  const identity = await getIdentity(await headers());
  const viewerLabel = identity.verified
    ? identity.kind === "key"
      ? identity.name || "API key"
      : identity.name || identity.email || "Signed-in editor"
    : "Signed out";
  const simulated = identity.verified && "simulated" in identity && identity.simulated;

  return (
    <BroadcastShell viewerLabel={viewerLabel} simulated={Boolean(simulated)}>
      {children}
    </BroadcastShell>
  );
}
