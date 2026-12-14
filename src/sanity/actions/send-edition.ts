import { useState } from "react";
import { getPublishedId, useClient, type DocumentActionComponent } from "sanity";
import { useToast } from "@sanity/ui/toast";
import { sanityEnv } from "../env";

interface PublishedEdition {
  _id?: string;
  title?: string;
  slug?: { current?: string };
  sentAt?: string;
}

interface SendResponse {
  ok?: boolean;
  error?: string;
  sent?: number;
  failed?: number;
}

const ERROR_MESSAGES: Record<string, string> = {
  not_configured:
    "El envío no está configurado en el servidor. Revisá las credenciales de Sanity, Resend y el almacén de suscriptores.",
  not_authorized:
    "La edición no tiene un pedido de envío vigente o su slug no coincide con la publicada.",
  already_sent: "Esta edición ya fue enviada; no se volvió a mandar.",
  send_failed:
    "El envío se reclamó pero algunos correos fallaron. No se reintenta automáticamente para evitar duplicados.",
};

/**
 * Studio document action for `newsletterEdition`.
 *
 * Uses the editor's authenticated Studio client to stamp `sendRequestedAt` on
 * the published document (write access in Sanity is the authorization), then
 * asks the website to execute the send. No secret is bundled here.
 */
export const sendEditionAction: DocumentActionComponent = (props) => {
  const client = useClient({ apiVersion: sanityEnv.apiVersion });
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);

  const published = props.published as PublishedEdition | null;
  const publishedId =
    published && typeof published._id === "string" ? getPublishedId(published._id) : null;
  const slug =
    published && typeof published.slug?.current === "string" && published.slug.current.length > 0
      ? published.slug.current
      : null;
  const sentAt =
    published && typeof published.sentAt === "string" && published.sentAt.length > 0
      ? published.sentAt
      : null;
  const title =
    published && typeof published.title === "string" && published.title.length > 0
      ? published.title
      : "esta edición";

  if (!published || !publishedId || !slug || sentAt) return null;

  const send = async () => {
    if (!publishedId || !slug) return;
    setSending(true);
    try {
      await client
        .patch(publishedId)
        .set({ sendRequestedAt: new Date().toISOString() })
        .commit();

      const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim();
      const origin = (
        configuredOrigin && configuredOrigin.length > 0
          ? configuredOrigin
          : typeof window !== "undefined"
            ? window.location.origin
            : ""
      ).replace(/\/+$/, "");

      const response = await fetch(`${origin}/api/newsletter/send`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const payload = (await response.json().catch(() => null)) as SendResponse | null;

      if (response.ok && payload?.ok) {
        toast.push({
          status: "success",
          title: "Edición enviada",
          description: `${payload.sent ?? 0} correos enviados.`,
        });
        return;
      }

      const code = payload?.error ?? "send_failed";
      const detail =
        code === "send_failed" && typeof payload?.failed === "number"
          ? ` Enviados: ${payload.sent ?? 0}; fallidos: ${payload.failed}.`
          : "";
      toast.push({
        status: "error",
        title: "No se pudo enviar la edición",
        description: `${ERROR_MESSAGES[code] ?? "El servidor rechazó el envío."}${detail}`,
      });
    } catch {
      toast.push({
        status: "error",
        title: "No se pudo enviar la edición",
        description:
          "No pudimos registrar el pedido o comunicarnos con el sitio. Probá de nuevo en unos minutos.",
      });
    } finally {
      setSending(false);
    }
  };

  return {
    label: "Enviar edición",
    title: "Enviar edición",
    tone: "positive",
    disabled: sending,
    onHandle: () => setConfirming(true),
    dialog: confirming
      ? {
          type: "confirm",
          tone: "positive",
          message: `¿Enviar «${title}» a todos los suscriptores confirmados? Esta acción sella el envío y no se puede repetir.`,
          confirmButtonText: "Enviar edición",
          cancelButtonText: "Cancelar",
          onConfirm: () => {
            setConfirming(false);
            void send();
          },
          onCancel: () => setConfirming(false),
        }
      : undefined,
  };
};

sendEditionAction.displayName = "SendEditionAction";
