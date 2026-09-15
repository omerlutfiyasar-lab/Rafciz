export type ProMembership={role:string;status:string;verificationStatus?:string|null;trialEndsAt?:string|null;paidUntil?:string|null};
export function hasActivePro(m:ProMembership|null,now=Date.now()){return !!m&&m.role==="pro"&&m.status==="active"&&m.verificationStatus==="approved"&&[m.trialEndsAt,m.paidUntil].some(value=>!!value&&Date.parse(value)>now)}
