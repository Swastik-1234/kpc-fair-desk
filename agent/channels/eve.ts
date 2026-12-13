import { eveChannel } from "eve/channels/eve";
import { localDev, placeholderAuth, vercelOidc, type AuthFn } from "eve/channels/auth";
import { REP_IDS } from "../lib/team.ts";

// Demo/eval identity: `x-expo-rep: anil` + the shared demo token admits a
// caller as that salesperson. Production would put real SSO here.
const repHeader: AuthFn<Request> = async (request) => {
  const rep = request.headers.get("x-expo-rep");
  const token = request.headers.get("x-expo-token");
  if (!rep || !(REP_IDS as string[]).includes(rep)) return null;
  const expected = process.env.EXPO_DEMO_TOKEN ?? (process.env.NODE_ENV !== "production" ? "dev" : undefined);
  if (!expected || token !== expected) return null;
  return { attributes: { rep }, authenticator: "expo-demo", principalId: `rep:${rep}`, principalType: "user" };
};

export default eveChannel({
  auth: [repHeader, vercelOidc(), localDev(), placeholderAuth()],
  // The lead book is shared by the team: any salesperson may open a teammate's
  // session (e.g. the sales head approving a draft). Who may APPROVE is
  // enforced separately by each tool's approval response policy.
  sessionAccess: async (caller) => caller.principalId.startsWith("rep:") || caller.principalId === "local-dev",
});
