import { NextResponse } from "next/server";
import { createSubscriberStore, StoreUnavailableError } from "@/lib/newsletter/store";
import { createEmailProvider } from "@/lib/newsletter/resend";
import { unsubscribeWithToken } from "@/lib/newsletter/subscribe";
export const runtime="nodejs"; export const dynamic="force-dynamic";
const codes:Record<string,string>={unsubscribed:"baja",already_unsubscribed:"ya-dado-de-baja",invalid_token:"token-invalido",expired_token:"token-vencido",not_found:"no-encontrado",not_configured:"no-configurado",store_failed:"error"};
export async function GET(request:Request){const token=new URL(request.url).searchParams.get("token")??"";let store=null;try{store=createSubscriberStore();}catch(e){if(!(e instanceof StoreUnavailableError))return NextResponse.redirect(new URL("/suscripcion?estado=error",request.url),303);}const result=await unsubscribeWithToken({token},{store,email:createEmailProvider(),now:new Date(),origin:new URL(request.url).origin,tokenSecret:process.env.NEWSLETTER_TOKEN_SECRET?.trim()||null});return NextResponse.redirect(new URL(`/suscripcion?estado=${codes[result]}`,request.url),303);}

const postStatuses: Record<string, number> = {
  unsubscribed: 200,
  already_unsubscribed: 200,
  invalid_token: 400,
  expired_token: 400,
  not_found: 404,
  not_configured: 503,
  store_failed: 500,
};

/** RFC 8058 one-click unsubscribe: mail clients POST to the signed token URL. */
export async function POST(request: Request): Promise<Response> {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (token.length === 0) {
    return NextResponse.json({ ok: false, error: "invalid_token" }, { status: 400 });
  }
  let store = null;
  try {
    store = createSubscriberStore();
  } catch (error) {
    if (!(error instanceof StoreUnavailableError)) {
      return NextResponse.json({ ok: false, error: "store_failed" }, { status: 500 });
    }
  }
  const result = await unsubscribeWithToken(
    { token },
    {
      store,
      email: createEmailProvider(),
      now: new Date(),
      origin: new URL(request.url).origin,
      tokenSecret: process.env.NEWSLETTER_TOKEN_SECRET?.trim() || null,
    },
  );
  const ok = result === "unsubscribed" || result === "already_unsubscribed";
  return NextResponse.json(
    ok ? { ok: true, status: result } : { ok: false, error: result },
    { status: postStatuses[result] ?? 500 },
  );
}
