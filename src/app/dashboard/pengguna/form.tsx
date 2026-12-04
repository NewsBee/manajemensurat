"use client";

import { useState } from "react";
import { createUser } from "./actions";

const inputClass = "w-full rounded-xl border border-[#d6e3dc] bg-white px-3.5 py-2.5 text-sm text-[#193435] outline-none transition focus:border-[#17665d] focus:ring-2 focus:ring-[#17665d]/15";

export function NewUserForm() {
  const [role, setRole] = useState("PEMOHON");
  const [applicantType, setApplicantType] = useState("MAHASISWA");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={createUser} className="grid gap-5 rounded-2xl border border-[#dce7e1] bg-white p-5 shadow-sm sm:p-7">
      <div>
        <h2 className="text-xl font-semibold">Tambah pengguna</h2>
        <p className="mt-1 text-sm text-slate-600">Akun langsung aktif setelah disimpan. Berikan kredensial kepada pengguna melalui saluran yang aman.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium">Nama lengkap
          <input required name="name" minLength={2} maxLength={120} autoComplete="off" className={inputClass} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">Email untuk login
          <input required type="email" name="email" maxLength={191} autoComplete="off" className={inputClass} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">Peran
          <select name="role" value={role} onChange={event => setRole(event.target.value)} className={inputClass}>
            <option value="PEMOHON">Pemohon</option>
            <option value="ADMIN_JURUSAN">Admin Jurusan</option>
            <option value="KETUA_JURUSAN">Ketua Jurusan</option>
          </select>
        </label>
        {role === "PEMOHON" && <label className="grid gap-1.5 text-sm font-medium">Jenis pemohon
          <select name="applicantType" value={applicantType} onChange={event => setApplicantType(event.target.value)} className={inputClass}>
            <option value="MAHASISWA">Mahasiswa</option>
            <option value="DOSEN">Dosen</option>
          </select>
        </label>}
        {role === "PEMOHON" && applicantType === "MAHASISWA" && <>
          <label className="grid gap-1.5 text-sm font-medium">NIM
            <input required name="nim" maxLength={50} autoComplete="off" className={inputClass} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">Program studi
            <input required name="studyProgram" maxLength={150} autoComplete="off" className={inputClass} />
          </label>
        </>}
        {role === "PEMOHON" && applicantType === "DOSEN" && <>
          <label className="grid gap-1.5 text-sm font-medium">NIP
            <input required name="nip" maxLength={50} autoComplete="off" className={inputClass} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">Unit akademik
            <input required name="academicUnit" maxLength={150} autoComplete="off" className={inputClass} />
          </label>
        </>}
      </div>

      <div className="grid gap-4 border-t border-[#e6eee9] pt-5 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium">Kata sandi awal
          <input required type={showPassword ? "text" : "password"} name="password" minLength={12} maxLength={128} autoComplete="new-password" className={inputClass} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">Ulangi kata sandi
          <input required type={showPassword ? "text" : "password"} name="passwordConfirm" minLength={12} maxLength={128} autoComplete="new-password" className={inputClass} />
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600 sm:col-span-2">
          <input type="checkbox" checked={showPassword} onChange={event => setShowPassword(event.target.checked)} className="size-4 accent-[#17665d]" />
          Tampilkan kata sandi
        </label>
        <p className="text-xs text-slate-500 sm:col-span-2">Minimal 12 karakter. Kata sandi tidak ditampilkan kembali setelah akun dibuat.</p>
      </div>

      <div className="flex justify-end border-t border-[#e6eee9] pt-5">
        <button className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#17665d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#10544c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17665d]">Buat akun</button>
      </div>
    </form>
  );
}
