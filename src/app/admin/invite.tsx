"use client";
import { useState } from "react";
import { request } from "../account";
export function Invite() {
  const [code, set] = useState("");
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  return (
    <section className="panel">
      <h2>Invitar a una persona</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const email = new FormData(e.currentTarget).get("email");
          wait(true);
          fail(false);
          set("");
          try {
            set(
              (
                await request<{ invitation: string }>(
                  "/api/admin/invitations",
                  { email },
                )
              ).invitation,
            );
          } catch {
            fail(true);
          } finally {
            wait(false);
          }
        }}
      >
        <label>
          Correo de la cuenta
          <input name="email" type="email" required onChange={() => set("")} />
        </label>
        <p>
          El código dura 24 horas. Emitir otro para el mismo correo invalida el
          anterior.
        </p>
        <button className="primary" disabled={busy}>
          Crear invitación
        </button>
      </form>
      {error && <p role="alert">No se pudo crear la invitación.</p>}
      {code && (
        <label>
          Comparte el código en privado
          <input value={code} readOnly onFocus={(e) => e.target.select()} />
        </label>
      )}
    </section>
  );
}
