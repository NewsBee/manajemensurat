"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { login, loginWithGoogle } from "@/app/actions";

const inputClass = "block w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#267368] focus:ring-4 focus:ring-[#267368]/15";

function LoginButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#17665d] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#17665d]/20 transition hover:bg-[#10544c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17665d] active:scale-[0.99] disabled:cursor-wait disabled:opacity-80"
    >
      {pending ? (
        <>
          <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" />
          Memproses masuk...
        </>
      ) : <>Masuk ke aplikasi <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></>}
    </button>
  );
}

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  return (
    <form action={login} className="mt-8 space-y-5">
      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-semibold text-[#253c3e]">Alamat email</label>
        <input id="email" required name="email" type="email" autoComplete="username" placeholder="nama@contoh.com" className={inputClass} />
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-sm font-semibold text-[#253c3e]">Kata sandi</label>
        <div className="relative">
          <input
            id="password"
            required
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Masukkan kata sandi"
            className={`${inputClass} pr-28`}
          />
          <button
            type="button"
            aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword(value => !value)}
            className="absolute inset-y-1 right-1 rounded-lg px-3 text-xs font-semibold text-[#17665d] transition hover:bg-[#e6f2ed] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17665d]"
          >
            {showPassword ? "Sembunyikan" : "Tampilkan"}
          </button>
        </div>
      </div>
      <LoginButton />
    </form>
  );
}

function GoogleButton() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} aria-busy={pending} className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17665d] disabled:cursor-wait disabled:opacity-70">
    {pending ? <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-slate-300 border-t-[#17665d] motion-reduce:animate-none" /> : <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5"><path fill="#4285F4" d="M21.35 12.26c0-.69-.06-1.35-.18-1.99H12v3.76h5.24a4.48 4.48 0 0 1-1.94 2.94v2.44h3.14c1.84-1.7 2.91-4.2 2.91-7.15Z"/><path fill="#34A853" d="M12 21.8c2.62 0 4.82-.87 6.43-2.39l-3.14-2.44c-.87.58-1.98.93-3.29.93-2.53 0-4.67-1.7-5.44-3.99H3.32v2.52A9.8 9.8 0 0 0 12 21.8Z"/><path fill="#FBBC05" d="M6.56 13.91a5.88 5.88 0 0 1 0-3.82V7.57H3.32a9.8 9.8 0 0 0 0 8.86l3.24-2.52Z"/><path fill="#EA4335" d="M12 6.1c1.43 0 2.72.49 3.74 1.47l2.8-2.8A9.34 9.34 0 0 0 12 2.2a9.8 9.8 0 0 0-8.68 5.37l3.24 2.52C7.33 7.8 9.47 6.1 12 6.1Z"/></svg>}
    {pending ? "Menghubungkan ke Google..." : "Masuk dengan Google"}
  </button>;
}

export function GoogleLoginForm() {
  return <form action={loginWithGoogle} className="mt-5"><GoogleButton /></form>;
}
