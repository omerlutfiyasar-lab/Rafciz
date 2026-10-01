export const subscriptionPlans={monthly:{months:1,priceKey:"usta_monthly_fee",label:"Aylık"},six_month:{months:6,priceKey:"usta_six_month_fee",label:"6 Aylık"},yearly:{months:12,priceKey:"usta_yearly_fee",label:"Yıllık"}} as const;
export type SubscriptionPlan=keyof typeof subscriptionPlans;
export function isSubscriptionPlan(value:string):value is SubscriptionPlan{return value in subscriptionPlans}
export function addUtcMonths(value:Date,months:number){const next=new Date(value),day=next.getUTCDate();next.setUTCDate(1);next.setUTCMonth(next.getUTCMonth()+months);const last=new Date(Date.UTC(next.getUTCFullYear(),next.getUTCMonth()+1,0)).getUTCDate();next.setUTCDate(Math.min(day,last));return next}
export function nextPaidUntil(now:Date,months:number,...accessEnds:(string|null|undefined)[]){const candidates=[now.getTime(),...accessEnds.map(value=>value?Date.parse(value):NaN).filter(Number.isFinite)],base=new Date(Math.max(...candidates));return addUtcMonths(base,months).toISOString()}
