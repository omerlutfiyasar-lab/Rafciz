import {hasTemporaryFreeAccess} from "../../lib/pro-access";
import {requireChatGPTUser} from "../chatgpt-auth";import CustomerDesk from "./customer-desk";export const dynamic="force-dynamic";export default async function Page(){const user=await requireChatGPTUser("/musteri");return <CustomerDesk email={user.email} freeAccess={hasTemporaryFreeAccess()}/>}
