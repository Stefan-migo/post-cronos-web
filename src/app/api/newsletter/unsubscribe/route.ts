import { NextResponse } from "next/server";
import { createSubscriberStore, StoreUnavailableError } from "@/lib/newsletter/store";
import { createEmailProvider } from "@/lib/newsletter/resend";
import { unsubscribeWithToken } from "@/lib/newsletter/subscribe";
export const runtime="nodejs"; export const dynamic="force-dynamic";
const codes:Record<string,string>={unsubscribed:"baja",already_unsubscribed:"ya-dado-de-baja",invalid_token:"token-invalido",expired_token:"token-vencido",not_found:"no-encontrado",not_configured:"no-configurado",store_failed:"error"};
export async function GET(request:Request){const token=new URL(request.url).searchParams.get("token")??"";let store=null;try{store=createSubscriberStore();}catch(e){if(!(e instanceof StoreUnavailableError))return NextResponse.redirect(new URL("/suscripcion?estado=error",request.url),303);}const result=await unsubscribeWithToken({token},{store,email:createEmailProvider(),now:new Date(),origin:new URL(request.url).origin,tokenSecret:process.env.NEWSLETTER_TOKEN_SECRET?.trim()||null});return NextResponse.redirect(new URL(`/suscripcion?estado=${codes[result]}`,request.url),303);}
