import type { Metadata } from "next";
import Link from "next/link";
import { getContentProvider } from "@/content";
import { ManageSubscriptionForm } from "@/components/newsletter/manage-subscription-form";

export const metadata: Metadata = {
  title: "Gestionar suscripción",
  description: "Gestionar la suscripción, pedir la baja o entender el estado de tu correo en Post-Cronos.",
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

const ESTADOS: Record<string, { tone: "ok" | "warn" | "error"; title: string; body: string }> = {
  confirmado: {
    tone: "ok",
    title: "Suscripción confirmada",
    body: "Tu suscripción ha sido confirmada, recibirás novedades de Post-Cronos en tu correo.",
  },
  "ya-confirmado": {
    tone: "ok",
    title: "Ya estaba confirmada",
    body: "Ese enlace ya se había usado. Tu suscripción sigue activa y no enviamos nada dos veces.",
  },
  baja: {
    tone: "ok",
    title: "Baja registrada",
    body: "Tu correo quedó dado de baja y no vas a recibir más ediciones. Podés volver a suscribirte cuando quieras.",
  },
  "ya-dado-de-baja": {
    tone: "ok",
    title: "Ya estabas dado de baja",
    body: "El correo figuraba como dado de baja desde antes. No cambiamos nada.",
  },
  "token-invalido": {
    tone: "error",
    title: "El enlace no es válido",
    body: "Puede que el enlace esté incompleto o modificado. Pedí uno nuevo abajo.",
  },
  "token-vencido": {
    tone: "warn",
    title: "El enlace venció",
    body: "Por seguridad, los enlaces tienen fecha de vencimiento. Pedí uno nuevo abajo.",
  },
  "no-encontrado": {
    tone: "warn",
    title: "No encontramos esa suscripción",
    body: "Ese correo no figura en el registro. Si tenías una suscripción pendiente de confirmar, el enlace no llegó a usarse.",
  },
  "no-configurado": {
    tone: "warn",
    title: "La gestión automática no está habilitada",
    body: "El servicio de envío todavía no está configurado en este entorno, así que no se registró ningún cambio.",
  },
  error: {
    tone: "error",
    title: "Algo falló",
    body: "No pudimos completar la operación. Probá de nuevo en unos minutos.",
  },
};

const TONES = {
  ok: "border-solar/40 bg-solar/5",
  warn: "border-warning/40 bg-warning/5",
  error: "border-warning/50 bg-warning/5",
} as const;

export default async function ManageSubscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  const { estado } = await searchParams;
  const settings = (await getContentProvider().getSiteSettings()).content;
  const known = estado ? ESTADOS[estado] : undefined;
  const statusBody =
    estado === "confirmado" && known
      ? settings.subscribeSuccessMessage?.trim() || known.body
      : known?.body;

  return (
    <article className="bg-void pb-24 pt-28 md:pt-36">
      <div className="container-pc max-w-2xl">
        <p className="eyebrow">Newsletter</p>
        <h1 className="display-lg mt-6 text-starlight">Gestionar suscripción</h1>

        {estado && !known ? (
          <div className="mt-8 rounded-2xl border border-warning/40 bg-warning/5 p-5">
            <p className="eyebrow text-warning">Estado desconocido</p>
            <p className="mt-2 text-sm text-muted">
              No reconocemos el estado «{estado}». Si venías de un enlace, pedí uno nuevo abajo.
            </p>
          </div>
        ) : null}

        {known ? (
          <div className={`mt-8 rounded-2xl border p-5 ${TONES[known.tone]}`} role="status">
            <p className="eyebrow text-starlight">{known.title}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">{statusBody}</p>
          </div>
        ) : null}

        <div className="mt-12 grid gap-10">
          <section>
            <h2 className="font-display text-2xl uppercase text-starlight">Darte de baja</h2>
            <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted">
              Escribí el correo con el que te suscribiste y te enviamos un enlace de baja. Por privacidad,
              la respuesta es la misma exista o no esa suscripción.
            </p>
            <div className="mt-6">
              <ManageSubscriptionForm fallbackEmail={settings.contactEmail} />
            </div>
          </section>

          <section>
            <h2 className="font-display text-2xl uppercase text-starlight">Volver a suscribirte</h2>
            <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted">
              Si te diste de baja y querés recibir las próximas ediciones, alcanza con suscribirte de
              nuevo desde{" "}
              <Link href="/newsletter" className="link-underline text-starlight">
                la página del newsletter
              </Link>
              .
            </p>
          </section>

          <section className="border-t border-line/60 pt-8">
            <h2 className="font-display text-2xl uppercase text-starlight">¿Necesitás ayuda?</h2>
            <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted">
              Si algo no funciona, escribinos a{" "}
              <a href={`mailto:${settings.contactEmail}`} className="link-underline text-starlight">
                {settings.contactEmail}
              </a>{" "}
              y lo resolvemos a mano.
            </p>
          </section>
        </div>
      </div>
    </article>
  );
}
