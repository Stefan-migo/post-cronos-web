import type { Metadata } from "next";
import { getContentProvider } from "@/content";
import { PendingNote } from "@/components/ui/pending-note";

export const metadata: Metadata = {
  title: "Privacidad",
  description:
    "Qué datos recibe Post-Cronos, para qué se usan, quién los procesa y cómo pedir la baja o la eliminación.",
};

/**
 * Written to be true rather than exhaustive: it describes only what this
 * application actually does today. It says plainly that a legal review is
 * pending and does not claim certifications or retention periods nobody agreed.
 */
export default async function PrivacyPage() {
  const settings = (await getContentProvider().getSiteSettings()).content;

  return (
    <article className="bg-void pb-24 pt-28 md:pt-36">
      <div className="container-pc max-w-3xl">
        <p className="eyebrow">Legal</p>
        <h1 className="display-lg mt-6 text-starlight">Privacidad</h1>
        <p className="prose-pc mt-6">
          Este texto describe qué datos recibe el sitio de Post-Cronos, para qué se usan y cómo pedir su
          eliminación. Está escrito sobre lo que el sitio hace hoy, no sobre lo que podría llegar a hacer.
        </p>

        <PendingNote
          className="mt-8"
          label="Revisión pendiente"
          message="Versión preliminar: falta la revisión legal y la designación formal del responsable de la base de datos. No se publica como texto definitivo hasta esa aprobación."
        />

        <div className="mt-12 grid gap-10">
          <section>
            <h2 className="font-display text-2xl uppercase text-starlight">Suscripción al newsletter</h2>
            <div className="prose-pc mt-4">
              <p>
                Para suscribirte pedimos únicamente tu dirección de correo, tu consentimiento explícito y
                la fecha en que lo diste. Guardamos también el texto exacto del consentimiento que
                aceptaste, para poder demostrar qué autorizaste.
              </p>
              <p>
                Usamos esos datos solo para enviarte las ediciones del newsletter de Post-Cronos. La
                suscripción queda activa al enviar el formulario: no hace falta un paso adicional de
                confirmación. Si tenías una suscripción pendiente de un envío anterior, se activa solo
                cuando abrís el enlace de confirmación que recibiste.
              </p>
              <p>
                Podés darte de baja en cualquier momento desde el enlace que aparece al pie de cada
                envío o desde{" "}
                <a href="/suscripcion" className="link-underline text-starlight">
                  gestión de suscripción
                </a>
                . La baja se registra con fecha. Una cuenta de suscriptor no otorga ningún permiso
                editorial sobre el sitio ni sobre el contenido.
              </p>
            </div>
          </section>

          <section>
            <h2 className="font-display text-2xl uppercase text-starlight">Formulario de contacto</h2>
            <div className="prose-pc mt-4">
              <p>
                Cuando escribís por el formulario recibimos tu nombre, tu correo, la organización si la
                indicás, el motivo de la consulta y el mensaje. Los usamos solo para responderte.
              </p>
              <p>
                Para evitar abuso usamos dos controles técnicos: un campo invisible que las personas no
                completan y un límite de envíos por origen. No perfilamos a quien escribe ni cruzamos
                esos datos con la suscripción al newsletter.
              </p>
            </div>
          </section>

          <section>
            <h2 className="font-display text-2xl uppercase text-starlight">Quién procesa los datos</h2>
            <div className="prose-pc mt-4">
              <p>
                El envío de correos se delega en un proveedor de email transaccional (Resend), que procesa
                las direcciones y el contenido de los mensajes por cuenta de Post-Cronos. El sitio no
                vende, alquila ni cede datos a terceros con fines publicitarios.
              </p>
              <p>
                El sitio no usa cookies de seguimiento ni herramientas de analítica de terceros. El
                ingreso con Google, si se habilita más adelante, será opcional y no reemplaza la
                suscripción por correo.
              </p>
            </div>
          </section>

          <section>
            <h2 className="font-display text-2xl uppercase text-starlight">Tus derechos</h2>
            <div className="prose-pc mt-4">
              <p>
                Podés pedir acceso, rectificación, actualización o supresión de tus datos, y retirar el
                consentimiento en cualquier momento, escribiendo a{" "}
                <a href={`mailto:${settings.contactEmail}`} className="link-underline text-starlight">
                  {settings.contactEmail}
                </a>
                . Respondemos por esa misma vía.
              </p>
              <p>
                La normativa aplicable en Argentina es la Ley 25.326 de Protección de los Datos Personales;
                la autoridad de aplicación es la Agencia de Acceso a la Información Pública, que también
                recibe denuncias.
              </p>
            </div>
          </section>

          <section>
            <h2 className="font-display text-2xl uppercase text-starlight">Cambios</h2>
            <div className="prose-pc mt-4">
              <p>
                Si cambiamos el tratamiento de datos, actualizamos esta página y la fecha de abajo antes de
                aplicar el cambio. El texto vigente es siempre el que está publicado acá.
              </p>
            </div>
          </section>
        </div>

        <p className="mt-14 border-t border-line/60 pt-6 text-xs text-muted">
          Última revisión editorial de este texto: diciembre de 2026. Pendiente de revisión legal.
        </p>
      </div>
    </article>
  );
}
