"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { login } from "@/app/actions";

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
