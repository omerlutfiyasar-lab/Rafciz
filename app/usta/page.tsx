import {requireChatGPTUser} from "../chatgpt-auth";
import Marketplace from "./marketplace";
import Notifications from "./notifications";
export const dynamic="force-dynamic";
export default async function Page(){const user=await requireChatGPTUser("/usta");return <><Marketplace email={user.email}/><Notifications/></>}
