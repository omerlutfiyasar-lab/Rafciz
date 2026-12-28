import { allowsDocumentFreeRegistration, hasTemporaryFreeAccess } from "../../lib/pro-access";
import { getChatGPTUser, chatGPTSignInPath } from "../chatgpt-auth";
import Membership from "./membership";
import RegistrationLanding from "./registration-landing";

export const dynamic = "force-dynamic";
export default async function Page() {
  const user = await getChatGPTUser();
  const documentFree = allowsDocumentFreeRegistration();
  const freeAccess = hasTemporaryFreeAccess();
  const signIn = chatGPTSignInPath("/uyelik");
  if (!user) return <RegistrationLanding signIn={signIn} customerSignIn={chatGPTSignInPath("/musteri")}
    proSignIn={chatGPTSignInPath("/uyelik?rol=usta#usta-kaydi")} documentFree={documentFree} freeAccess={freeAccess}/>;
  return <Membership documentFree={documentFree} freeAccess={freeAccess} user={{ name: user.displayName, email: user.email }} signIn={signIn}/>;
}
