import { getIdentity } from "../../../../cursor/identity";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const identity = await getIdentity(request);
  if (!identity.verified) {
    return Response.json(
      { verified: false, reason: identity.reason },
      { headers: { "cache-control": "private, no-store" } },
    );
  }
  return Response.json(
    {
      verified: true,
      kind: identity.kind,
      name: identity.name,
      email: identity.email,
      appVisibility: identity.appVisibility,
      simulated: identity.simulated,
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}
