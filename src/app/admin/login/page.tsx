"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [requires2FA, setRequires2FA] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          ...(requires2FA && totp ? { totp } : {}),
          website: "",
        }),
      });
      const data = await response.json();
      if (response.ok && data.ok) {
        router.push("/admin");
        return;
      }
      if (data.requires2FA) {
        setRequires2FA(true);
        return;
      }
      setError(data.error ?? "No se pudo iniciar sesión");
    } catch {
      setError("No se pudo conectar con el servidor");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B0A14] px-4 text-white">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-[#A855F7]/40 bg-[#131122] p-8 shadow-2xl"
      >
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#FACC15]">
          Kiosco Matoba 24HS
        </p>
        <h1 className="mt-2 text-2xl font-black">Panel administrativo</h1>
        <p className="mt-1 text-sm text-white/60">Villa María · Córdoba</p>

        <label htmlFor="admin-email" className="mt-6 block text-sm font-medium">Email</label>
        <input
          id="admin-email"
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 outline-none focus:border-[#A855F7]"
        />

        <label htmlFor="admin-password" className="mt-4 block text-sm font-medium">Contraseña</label>
        <input
          id="admin-password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 outline-none focus:border-[#A855F7]"
        />

        {requires2FA && (
          <>
            <label htmlFor="admin-totp" className="mt-4 block text-sm font-medium">
              Código de Google Authenticator
            </label>
            <input
              id="admin-totp"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              value={totp}
              onChange={(event) => setTotp(event.target.value)}
              className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 outline-none focus:border-[#A855F7]"
            />
          </>
        )}

        {/* Honeypot: oculto para usuarios, visible para bots. */}
        <div className="absolute -left-[9999px]" aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input
            id="website"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value=""
            readOnly
          />
        </div>

        {error && (
          <p role="alert" className="mt-4 text-sm text-[#EC4899]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-lg bg-[#A855F7] px-4 py-2.5 font-bold text-[#0B0A14] transition hover:bg-[#EC4899] disabled:opacity-50"
        >
          {loading ? "Ingresando…" : "Ingresar"}
        </button>
      </form>
    </main>
  );
}
