import {requireChatGPTUser} from "../chatgpt-auth";
import JobRequestForm from "./request-form";
import "./request.css";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{category?:string;title?:string;description?:string}>}){
 const params=await searchParams;
 const category=typeof params.category==="string"?params.category:"";
 const title=typeof params.title==="string"?params.title.slice(0,120):"";
 const description=typeof params.description==="string"?params.description.slice(0,4000):"";
 await requireChatGPTUser(`/is-ilani?${new URLSearchParams({category,title,description})}`);
 return <JobRequestForm initialCategory={category} initialTitle={title} initialDescription={description}/>;
}
