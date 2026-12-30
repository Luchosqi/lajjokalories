"use client";
import { appPath } from "@/paths";
import { useState } from "react";
import { Flame } from "lucide-react";
export async function request<T>(
  url: string,
  body?: unknown,
  method = body ? "POST" : "GET",
): Promise<T> {
  const response = await fetch(appPath(url), {
    method,
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    if (response.status === 401 && !url.startsWith("/api/auth"))
      location.reload();
    throw new Error("Solicitud rechazada");
  }
  return response.json();
}
export function Account({
  status = "ready",
  closed = false,
}: {
  status?: "ready" | "demo" | "unavailable";
  closed?: boolean;
}) {
  const [signup, toggle] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <main style={{ maxWidth: 540, paddingInline: "min(5%, 32px)" }}>
      <header style={{ flexWrap: "wrap", gap: 8 }}>
        <strong>
          <Flame aria-hidden="true" />
          LajjoKalories
        </strong>
        {closed ? (
          <a
            href={appPath("/presentacion")}
            style={{ color: "inherit", paddingBlock: 12 }}
          >
            Ver presentación
          </a>
        ) : (
          <a
            href={appPath("/")}
            style={{
              color: "inherit",
              display: "inline-flex",
              alignItems: "center",
              minHeight: 44,
            }}
          >
            ← Volver a la portada
          </a>
        )}
      </header>
      <h1>{signup ? "Activa tu invitación" : "Inicia sesión"}</h1>
      {status === "unavailable" ? (
        <section className="panel">
          <p role="alert">El acceso no está disponible en este momento.</p>
          <a href={appPath("/acceso")} style={actionLink} className="primary">
            Volver a intentar
          </a>
        </section>
      ) : (
        <form
          className="panel"
          method="post"
          autoComplete={status === "demo" ? "off" : "on"}
          onSubmit={async (e) => {
            e.preventDefault();
            if (status !== "ready" || busy) return;
            const data = Object.fromEntries(new FormData(e.currentTarget));
            setBusy(true);
            setError(false);
            try {
              await request(
                "/api/auth/" + (signup ? "sign-up" : "sign-in") + "/email",
                data,
              );
              location.replace(appPath("/"));
            } catch {
              setError(true);
              setBusy(false);
            }
          }}
        >
          {status === "demo" && (
            <>
              <p>
                El acceso no está configurado en este entorno de desarrollo.
                Puedes probar el diario sin crear una cuenta.
              </p>
              <a
                href={appPath("/?demo=1")}
                style={actionLink}
                className="primary"
              >
                Abrir el diario de demostración
              </a>
            </>
          )}
          <fieldset
            disabled={status === "demo" || busy}
            style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
          >
            {signup && (
              <label>
                Nombre
                <input
                  name="name"
                  autoComplete="name"
                  required
                  maxLength={100}
                />
              </label>
            )}
            <label>
              Correo electrónico
              <input name="email" type="email" autoComplete="email" required />
            </label>
            <label>
              Contraseña
              {signup && <small> (12 a 128 caracteres)</small>}
              <input
                key={signup ? "new" : "current"}
                name="password"
                type="password"
                autoComplete={signup ? "new-password" : "current-password"}
                minLength={12}
                maxLength={128}
                required
              />
            </label>
            {signup && (
              <label>
                Código de invitación
                <input name="invitation" autoComplete="off" required />
              </label>
            )}
            {error && (
              <p role="alert">
                {signup
                  ? "No se pudo crear la cuenta. Revisa el correo y el código. Si tu invitación venció, pide una nueva."
                  : "No se pudo acceder. Revisa los datos e inténtalo de nuevo."}
              </p>
            )}
            <button
              type="submit"
              disabled={status === "demo" || busy}
              className="primary"
            >
              {busy ? "Un momento…" : signup ? "Crear cuenta" : "Entrar"}
            </button>
          </fieldset>
          {!closed && (
            <button
              disabled={busy}
              type="button"
              style={{ width: "100%" }}
              onClick={() => {
                toggle(!signup);
                setError(false);
              }}
            >
              {signup ? "Ya tengo cuenta" : "Tengo una invitación"}
            </button>
          )}
        </form>
      )}
    </main>
  );
}

const actionLink = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  textDecoration: "none",
  textAlign: "center",
  padding: 10,
} as const;
