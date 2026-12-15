import { useState } from "react";
import { getPublishedId, useClient, type DocumentActionComponent } from "sanity";
import { useToast } from "@sanity/ui/toast";
import { sanityEnv } from "../env";

interface EditionDoc {
  _id?: string;
  title?: string;
  slug?: { current?: string };
  excerpt?: string;
  releasedAt?: string;
  sendAt?: string;
  sendRequestedAt?: string;
  sentAt?: string;
  seoTitle?: string;
  seoDescription?: string;
  cover?: unknown;
  coverAlt?: string;
  body?: unknown;
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("es-AR", { dateStyle: "long", timeStyle: "short" });
}

function imageMetaError(value: Record<string, unknown>, label: string): string | null {
  const alt = value.alt;
  if (!nonEmpty(alt)) return `${label} necesita texto alternativo.`;
  if (alt.length > 240) return `${label}: el texto alternativo admite hasta 240 caracteres.`;
  const caption = value.caption;
  if (caption !== undefined && caption !== null && (typeof caption !== "string" || caption.length > 300)) {
    return `${label}: el epígrafe admite hasta 300 caracteres.`;
  }
  const credit = value.credit;
  if (credit !== undefined && credit !== null && (typeof credit !== "string" || credit.length > 160)) {
    return `${label}: el crédito admite hasta 160 caracteres.`;
  }
  return null;
}

function bodyValidationMessage(body: unknown): string | null {
  if (!Array.isArray(body) || body.length === 0) return "El cuerpo está vacío.";
  if (body.length > 120) return "El cuerpo admite hasta 120 bloques.";
  for (const node of body) {
    if (!node || typeof node !== "object") return "Hay un bloque inválido en el cuerpo.";
    const value = node as {
      _type?: unknown;
      alt?: unknown;
      caption?: unknown;
      credit?: unknown;
      columns?: unknown;
      images?: unknown;
    };
    if (value._type === "block") continue;
    if (value._type === "newsletterImage") {
      const error = imageMetaError(value as Record<string, unknown>, "Cada imagen del cuerpo");
      if (error) return error;
      continue;
    }
    if (value._type === "newsletterGallery") {
      const columns = Number(value.columns);
      if (columns !== 2 && columns !== 3) return "La galería tiene que tener 2 o 3 columnas.";
      if (!Array.isArray(value.images) || value.images.length < 2 || value.images.length > 9) {
        return "La galería necesita entre 2 y 9 imágenes.";
      }
      for (const image of value.images) {
        if (!image || typeof image !== "object") return "Hay una imagen inválida en la galería.";
        const error = imageMetaError(image as Record<string, unknown>, "Cada imagen de la galería");
        if (error) return error;
      }
      continue;
    }
    return "Hay un bloque de cuerpo desconocido.";
  }
  return null;
}

function validationMessage(doc: EditionDoc): string | null {
  if (!nonEmpty(doc.title)) return "Falta el título.";
  if (doc.title.length > 140) return "El título admite hasta 140 caracteres.";
  if (!nonEmpty(doc.slug?.current) || doc.slug.current.length > 120 || !SLUG_PATTERN.test(doc.slug.current)) {
    return "El slug es obligatorio, admite hasta 120 caracteres y solo minúsculas, números y guiones simples.";
  }
  if (!nonEmpty(doc.excerpt)) return "Falta el resumen.";
  if (doc.excerpt.length > 400) return "El resumen admite hasta 400 caracteres.";
  if (!nonEmpty(doc.seoTitle)) return "Falta el título SEO.";
  if (doc.seoTitle.length > 70) return "El título SEO admite hasta 70 caracteres.";
  if (!nonEmpty(doc.seoDescription)) return "Falta la descripción SEO.";
  if (doc.seoDescription.length > 180) return "La descripción SEO admite hasta 180 caracteres.";
  const bodyError = bodyValidationMessage(doc.body);
  if (bodyError) return bodyError;
  if (doc.cover && !nonEmpty(doc.coverAlt)) return "La portada necesita texto alternativo.";
  return null;
}

function targetDocumentId(
  draft: EditionDoc | null,
  published: EditionDoc | null,
): string | null {
  if (draft && nonEmpty(draft._id)) return draft._id;
  if (published && nonEmpty(published._id)) return getPublishedId(published._id);
  return null;
}

/**
 * Studio action for `newsletterEdition`: stamps `sendRequestedAt` on the draft
 * (or published document) when `sendAt` and `releasedAt` are valid. The editor's
 * Sanity session authorizes the schedule; the cron does the publish and send.
 */
export const scheduleEditionAction: DocumentActionComponent = (props) => {
  const client = useClient({ apiVersion: sanityEnv.apiVersion });
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);

  const draft = (props.draft ?? null) as EditionDoc | null;
  const published = (props.published ?? null) as EditionDoc | null;
  const doc = draft ?? published;
  const targetId = targetDocumentId(draft, published);
  const sentAt = Boolean(
    (draft && nonEmpty(draft.sentAt)) || (published && nonEmpty(published.sentAt)),
  );
  const requested = Boolean(
    (draft && nonEmpty(draft.sendRequestedAt)) || (published && nonEmpty(published.sendRequestedAt)),
  );
  const title = doc && nonEmpty(doc.title) ? doc.title : "esta edición";

  if (!doc || !targetId || sentAt || requested) return null;

  const sendAt = doc.sendAt ?? "";
  const releasedAt = doc.releasedAt ?? "";

  const onHandle = () => {
    const contentError = validationMessage(doc);
    if (contentError) {
      toast.push({
        status: "error",
        title: "No se puede programar la edición",
        description: contentError,
      });
      return;
    }
    if (!nonEmpty(sendAt) || Number.isNaN(Date.parse(sendAt))) {
      toast.push({
        status: "error",
        title: "Falta la fecha de envío programada",
        description: "Completá «Fecha de envío programada» antes de programar la edición.",
      });
      return;
    }
    if (Date.parse(sendAt) <= Date.now()) {
      toast.push({
        status: "error",
        title: "La fecha de envío programada tiene que estar en el futuro",
        description: "Elegí una fecha y hora posteriores a ahora.",
      });
      return;
    }
    if (!nonEmpty(releasedAt) || Number.isNaN(Date.parse(releasedAt))) {
      toast.push({
        status: "error",
        title: "Falta la fecha de liberación",
        description: "Completá «Fecha de liberación» antes de programar la edición.",
      });
      return;
    }
    if (Date.parse(releasedAt) < Date.parse(sendAt)) {
      toast.push({
        status: "error",
        title: "La fecha de liberación es anterior al envío",
        description:
          "La fecha de liberación tiene que ser igual o posterior a la fecha de envío programada.",
      });
      return;
    }
    setConfirming(true);
  };

  const schedule = async () => {
    if (!targetId) return;
    setSaving(true);
    try {
      await client
        .patch(targetId)
        .set({ sendRequestedAt: new Date().toISOString() })
        .commit();
      toast.push({
        status: "success",
        title: "Edición programada",
        description: `Se publicará y enviará el ${formatDate(sendAt)}.`,
      });
    } catch {
      toast.push({
        status: "error",
        title: "No se pudo programar la edición",
        description: "No pudimos guardar la solicitud en Sanity. Probá de nuevo en unos minutos.",
      });
    } finally {
      setSaving(false);
    }
  };

  return {
    label: "Programar edición",
    title: "Programar edición",
    tone: "positive",
    disabled: saving,
    onHandle,
    dialog: confirming
      ? {
          type: "confirm",
          tone: "positive",
          message: `¿Programar «${title}» para el ${formatDate(sendAt)}? El cron la publicará y la enviará a todos los suscriptores confirmados.`,
          confirmButtonText: "Programar edición",
          cancelButtonText: "Cancelar",
          onConfirm: () => {
            setConfirming(false);
            void schedule();
          },
          onCancel: () => setConfirming(false),
        }
      : undefined,
  };
};

scheduleEditionAction.displayName = "ScheduleEditionAction";

/** Studio action to cancel a schedule before the cron runs. */
export const cancelScheduledEditionAction: DocumentActionComponent = (props) => {
  const client = useClient({ apiVersion: sanityEnv.apiVersion });
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);

  const draft = (props.draft ?? null) as EditionDoc | null;
  const published = (props.published ?? null) as EditionDoc | null;
  const doc = draft ?? published;
  const title = doc && nonEmpty(doc.title) ? doc.title : "esta edición";
  const hasSent = Boolean(
    (draft && nonEmpty(draft.sentAt)) || (published && nonEmpty(published.sentAt)),
  );
  const hasRequested = Boolean(
    (draft && nonEmpty(draft.sendRequestedAt)) || (published && nonEmpty(published.sendRequestedAt)),
  );
  const cancellationIds: string[] = [];
  if (draft && nonEmpty(draft._id)) cancellationIds.push(draft._id);
  if (published && nonEmpty(published._id)) cancellationIds.push(getPublishedId(published._id));
  const uniqueIds = Array.from(new Set(cancellationIds));

  if (!doc || uniqueIds.length === 0 || !hasRequested || hasSent) return null;

  const cancel = async () => {
    setSaving(true);
    try {
      await Promise.all(
        uniqueIds.map((id) => client.patch(id).unset(["sendRequestedAt"]).commit()),
      );
      toast.push({
        status: "success",
        title: "Programación cancelada",
        description: "La edición no se publicará ni enviará en la fecha programada.",
      });
    } catch {
      toast.push({
        status: "error",
        title: "No se pudo cancelar la programación",
        description: "Probá de nuevo en unos minutos.",
      });
    } finally {
      setSaving(false);
    }
  };

  return {
    label: "Cancelar programación",
    title: "Cancelar programación",
    tone: "caution",
    disabled: saving,
    onHandle: () => setConfirming(true),
    dialog: confirming
      ? {
          type: "confirm",
          tone: "caution",
          message: `¿Cancelar la programación de «${title}»? La edición no se publicará ni enviará en la fecha programada.`,
          confirmButtonText: "Cancelar programación",
          cancelButtonText: "Volver",
          onConfirm: () => {
            setConfirming(false);
            void cancel();
          },
          onCancel: () => setConfirming(false),
        }
      : undefined,
  };
};

cancelScheduledEditionAction.displayName = "CancelScheduledEditionAction";
