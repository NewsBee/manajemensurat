import type { ApplicantType, UserRole } from "@/generated/prisma/enums";

export type NewUserInput = {
  email: string;
  name: string;
  role: UserRole;
  applicantType: ApplicantType | null;
  nim: string | null;
  nip: string | null;
  studyProgram: string | null;
  academicUnit: string | null;
  password: string;
};

export function parseNewUser(form: FormData): { data: NewUserInput; error?: never } | { data?: never; error: string } {
  const value = (key: string) => {
    const raw = form.get(key);
    return typeof raw === "string" ? raw.trim() : "";
  };
  const email = value("email").toLowerCase();
  const name = value("name");
  const role = value("role");
  const applicantType = value("applicantType");
  const nim = value("nim");
  const nip = value("nip");
  const studyProgram = value("studyProgram");
  const academicUnit = value("academicUnit");
  const password = form.get("password");
  const passwordConfirm = form.get("passwordConfirm");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 191) return { error: "email" };
  if (name.length < 2 || name.length > 120) return { error: "name" };
  if (!["PEMOHON", "ADMIN_JURUSAN", "KETUA_JURUSAN"].includes(role)) return { error: "role" };
  if (typeof password !== "string" || password.length < 12 || password.length > 128) return { error: "password" };
  if (password !== passwordConfirm) return { error: "confirm" };

  if (role === "PEMOHON") {
    if (applicantType === "MAHASISWA") {
      if (!nim || nim.length > 50 || !studyProgram || studyProgram.length > 150) return { error: "student" };
      return { data: { email, name, role, applicantType, nim, nip: null, studyProgram, academicUnit: null, password } };
    }
    if (applicantType === "DOSEN") {
      if (!nip || nip.length > 50 || !academicUnit || academicUnit.length > 150) return { error: "lecturer" };
      return { data: { email, name, role, applicantType, nim: null, nip, studyProgram: null, academicUnit, password } };
    }
    return { error: "applicantType" };
  }

  return { data: { email, name, role: role as UserRole, applicantType: null, nim: null, nip: null, studyProgram: null, academicUnit: null, password } };
}
