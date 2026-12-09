import "server-only";
import { DEMO_ACCOUNTS } from "@/lib/seed/demo";
import { getModeInfo, oauthProviders } from "../config";
import { getViewer } from "./session";

const LABELS: Record<string, string> = { admin: "Adminisztrátor", moderator: "Moderátor", teacher: "Tanár", student: "Diák" };

/** Az auth-oldalak szerveroldali paraméterei (mód, engedélyezett OAuth-gombok, demo fiókok). */
export async function authPageProps() {
  const mode = getModeInfo().mode;
  const viewer = await getViewer().catch(() => null);
  return {
    mode, providers: oauthProviders(), isGuest: !!viewer?.isGuest, signedIn: !!viewer && !viewer.isGuest,
    demoAccounts: mode === "demo" ? DEMO_ACCOUNTS.map((a) => ({ label: LABELS[a.key] ?? a.key, email: a.email, password: a.password })) : []
  };
}
