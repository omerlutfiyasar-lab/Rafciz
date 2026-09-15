import {requireChatGPTUser} from "../chatgpt-auth";
import Moderation from "./moderation";
import Dashboard from "./dashboard";
export const dynamic="force-dynamic";
const owner="omerlutfiyasar@gmail.com";
export default async function Admin(){const user=await requireChatGPTUser("/yonetim");if(user.email.toLowerCase()!==owner)return <main className="sales-denied"><h1>Bu bölüm mağaza sahibine özeldir.</h1><a href="/magaza">Mağazaya dön</a></main>;return <><Dashboard/><Moderation/></>}
