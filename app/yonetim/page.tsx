import { isAppAdmin } from "../../lib/admin-access";
import {requireChatGPTUser} from "../chatgpt-auth";
import Moderation from "./moderation";
import Dashboard from "./dashboard";
export const dynamic="force-dynamic";

export default async function Admin(){const user=await requireChatGPTUser("/yonetim");if(!isAppAdmin(user.email))return <main className="sales-denied"><h1>Bu bölüm yöneticilere özeldir.</h1><a href="/magaza">Mağazaya dön</a></main>;return <><Dashboard/><Moderation/></>}
