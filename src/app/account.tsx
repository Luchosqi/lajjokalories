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
export function Account() {
  const [signup, toggle] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <main style={{ maxWidth: 540 }}>
      <header>
        <strong>
          <Flame />
          LajjoKalories
        </strong>
      </header>
      <h1>{signup ? "Activa tu invitación" : "Inicia sesión"}</h1>
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget));
          setBusy(true);
          setError(false);
          try {
            await request(
              "/api/auth/" + (signup ? "sign-up" : "sign-in") + "/email",
              data,
            );
            location.reload();
          } catch {
            setError(true);
            setBusy(false);
          }
        }}
      >
        {signup && (
          <label>
            Nombre
            <input name="name" autoComplete="name" required maxLength={100} />
          </label>
        )}
        <label>
          Correo electrónico
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Contraseña
          <input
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
            No se pudo acceder. Revisa los datos e inténtalo de nuevo.
          </p>
        )}
        <button disabled={busy} className="primary">
          {signup ? "Crear cuenta" : "Entrar"}
        </button>
        <button
          disabled={busy}
          type="button"
          onClick={() => {
            toggle(!signup);
            setError(false);
          }}
        >
          {signup ? "Ya tengo cuenta" : "Tengo una invitación"}
        </button>
      </form>
    </main>
  );
}
