import {getChatGPTUser,chatGPTSignInPath} from "../chatgpt-auth";
import Membership from "./membership";
export const dynamic="force-dynamic";
export default async function Page(){const user=await getChatGPTUser();return <Membership user={user?{name:user.displayName,email:user.email}:null} signIn={chatGPTSignInPath("/uyelik")}/>}
