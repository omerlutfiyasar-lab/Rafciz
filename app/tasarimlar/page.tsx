import {requireChatGPTUser} from "../chatgpt-auth";
import SavedDesigns from "./saved-designs";
export const dynamic="force-dynamic";
export default async function Page(){await requireChatGPTUser('/tasarimlar');return <SavedDesigns/>}
