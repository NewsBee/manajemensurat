import "dotenv/config";
import { createHash } from "node:crypto";
import { getPrisma } from "../src/lib/prisma";
import { removePrivate, storePrivate } from "../src/lib/private-files";
import { transitionApplication } from "../src/lib/workflow";
import type { Prisma } from "../src/generated/prisma/client";
import type { DocumentKind, ProcessingRoute } from "../src/generated/prisma/enums";

const url = new URL(process.env.DATABASE_URL ?? "");
if (process.env.NODE_ENV === "production" || process.env.ALLOW_DEMO_SEED !== "true" || url.protocol !== "mysql:" || !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
  throw new Error("Data demo hanya boleh dibuat pada MySQL lokal dengan ALLOW_DEMO_SEED=true.");
}

// PDF kecil yang dapat dibuka pembaca PDF. Seluruh isinya menegaskan bahwa dokumen ini simulasi.
function demoPdf(label: string) {
  const line = (s: string) => s.replace(/[()\\]/g, "\\$&").replace(/[^\x20-\x7e]/g, "?");
  const stream = `BT /F1 23 Tf 50 760 Td (${line("SIMULASI - TIDAK SAH")}) Tj /F1 13 Tf 0 -44 Td (${line(label)}) Tj 0 -28 Td (${line("Data demo aplikasi. Bukan surat resmi UNTAN.")}) Tj 0 -24 Td (${line("Tanpa tanda tangan dan tanpa cap resmi.")}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let content = "%PDF-1.4\n";
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(content));
    content += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xref = Buffer.byteLength(content);
  content += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) content += `${String(offset).padStart(10, "0")} 00000 n \n`;
  content += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(content);
}

type Stored = Awaited<ReturnType<typeof storePrivate>>;
async function document(tx: Prisma.TransactionClient, args: {
  applicationId: string; kind: DocumentKind; title: string; issuer?: string;
  officialNumber?: string; uploadedById: string; stored: Stored; bytes: Buffer;
}) {
  return tx.document.create({ data: {
    applicationId: args.applicationId, kind: args.kind, title: args.title,
    issuer: args.issuer, officialNumber: args.officialNumber,
    letterDate: args.officialNumber ? new Date() : undefined,
    versions: { create: {
      version: 1, originalFileName: `${args.kind.toLowerCase()}-SIMULASI.pdf`,
      mimeType: "application/pdf", sizeBytes: BigInt(args.bytes.length),
      sha256: createHash("sha256").update(args.bytes).digest("hex"),
      storageBucket: args.stored.bucket, storageKey: args.stored.key,
      uploadedById: args.uploadedById, note: "SIMULASI / TIDAK SAH",
    } },
  } });
}

const scenarios = [
  { tracking: "00000000-0000-4000-8000-000000000101", route: "JURUSAN" as ProcessingRoute,
    applicantEmail: "mahasiswa.dev@example.test", letterCode: "survei", subject: "SIMULASI survei kelompok bangunan bersejarah",
    destination: "Lokasi studi contoh", number: "DEMO-JUR-001-TIDAK-RESMI",
    specificData: { purpose: "Simulasi pembelajaran", surveyLocation: "Lokasi studi contoh", surveyPurpose: "Observasi contoh", surveyDate: "2026-12-12", participants: ["Peserta Contoh A", "Peserta Contoh B"] } },
  { tracking: "00000000-0000-4000-8000-000000000102", route: "FAKULTAS" as ProcessingRoute,
    applicantEmail: "dosen.dev@example.test", letterCode: "narasumber", subject: "SIMULASI penugasan narasumber",
    destination: "Penyelenggara contoh", number: "DEMO-PENGANTAR-002-TIDAK-RESMI",
    specificData: { purpose: "Simulasi pembelajaran", speakerMode: "PENUGASAN", activity: "Seminar contoh", targetParty: "Penyelenggara contoh" } },
];

async function main() {
  const db = getPrisma();
  try {
    const admin = await db.user.findUnique({ where: { email: "admin.dev@example.test" } });
    const chair = await db.user.findUnique({ where: { email: "ketua.dev@example.test" } });
    if (!admin || !chair) throw new Error("Jalankan seed akun pengembangan terlebih dahulu.");
    for (const item of scenarios) {
      if (await db.application.findUnique({ where: { trackingNumber: item.tracking } })) {
        console.log(`Lewati ${item.tracking}: data demo sudah ada.`);
        continue;
      }
      const applicant = await db.user.findUnique({ where: { email: item.applicantEmail } });
      const letterType = await db.letterType.findUnique({ where: { code: item.letterCode } });
      if (!applicant || !letterType) throw new Error("Akun pemohon atau jenis surat demo belum tersedia.");
      const sourceBytes = demoPdf("Surat pengajuan asli contoh");
      const signedBytes = demoPdf(item.route === "JURUSAN" ? "Hasil jurusan contoh" : "Pengantar fakultas contoh");
      const finalBytes = item.route === "FAKULTAS" ? demoPdf("Hasil fakultas contoh") : null;
      const stored: Stored[] = [];
      try {
        stored.push(await storePrivate({ bytes: sourceBytes, name: "pengajuan-SIMULASI.pdf", mime: "application/pdf", sha256: createHash("sha256").update(sourceBytes).digest("hex") }));
        stored.push(await storePrivate({ bytes: signedBytes, name: "pengantar-atau-hasil-SIMULASI.pdf", mime: "application/pdf", sha256: createHash("sha256").update(signedBytes).digest("hex") }));
        if (finalBytes) stored.push(await storePrivate({ bytes: finalBytes, name: "hasil-fakultas-SIMULASI.pdf", mime: "application/pdf", sha256: createHash("sha256").update(finalBytes).digest("hex") }));
        const id = await db.$transaction(async tx => {
          const app = await tx.application.create({ data: {
            trackingNumber: item.tracking, applicantId: applicant.id, letterTypeId: letterType.id,
            subject: item.subject, destination: item.destination, specificData: item.specificData,
            route: "JURUSAN", status: "DIAJUKAN", submittedAt: new Date(),
          } });
          await tx.statusHistory.create({ data: { applicationId: app.id, actorId: applicant.id, fromStatus: "DRAF", toStatus: "DIAJUKAN", visibility: "PEMOHON", note: "Pemohon mengirim pengajuan contoh." } });
          await document(tx, { applicationId: app.id, kind: "SURAT_PENGAJUAN_ASLI", title: "Pengajuan asli SIMULASI", uploadedById: applicant.id, stored: stored[0], bytes: sourceBytes });
          await transitionApplication(tx, { id: app.id, actorId: admin.id, role: "ADMIN_JURUSAN", step: "TERIMA", from: "DIAJUKAN", route: item.route, note: "Pengajuan contoh diterima untuk demonstrasi." });
          await tx.letterDraft.create({ data: { applicationId: app.id, version: 1, recipient: item.destination, subject: item.subject, body: "Isi draf SIMULASI. Bukan naskah resmi UNTAN.", closing: "Penutup contoh.", status: "DIPERIKSA", createdById: admin.id } });
          await transitionApplication(tx, { id: app.id, actorId: admin.id, role: "ADMIN_JURUSAN", step: "AJUKAN_DRAF", from: "PENYUSUNAN_DRAF", note: "Draf contoh dikirim untuk pemeriksaan." });
          await transitionApplication(tx, { id: app.id, actorId: chair.id, role: "KETUA_JURUSAN", step: "SETUJUI_DRAF", from: "PEMERIKSAAN_KETUA", note: "Persetujuan draf simulasi." });
          await tx.letterDraft.update({ where: { applicationId_version: { applicationId: app.id, version: 1 } }, data: { status: "DISETUJUI", reviewedById: chair.id, reviewedAt: new Date(), reviewNote: "Simulasi pemeriksaan; bukan persetujuan nyata." } });
          const signed = await document(tx, { applicationId: app.id, kind: item.route === "JURUSAN" ? "SURAT_JURUSAN_DITANDATANGANI" : "PENGANTAR_FAKULTAS_DITANDATANGANI", title: `${item.subject} — SIMULASI TANPA TANDA TANGAN`, issuer: "SIMULASI Jurusan Arsitektur UNTAN", officialNumber: item.number, uploadedById: admin.id, stored: stored[1], bytes: signedBytes });
          await tx.agendaEntry.create({ data: { direction: "KELUAR", documentId: signed.id, documentVersion: 1, letterNumber: item.number, agendaDate: new Date(), letterDate: new Date(), sender: "SIMULASI Jurusan Arsitektur UNTAN", recipient: item.route === "FAKULTAS" ? "SIMULASI Fakultas Teknik UNTAN" : item.destination, subject: item.subject, recordedById: admin.id } });
          await transitionApplication(tx, { id: app.id, actorId: admin.id, role: "ADMIN_JURUSAN", step: "CATAT_TANDA_TANGAN", from: "MENUNGGU_TANDA_TANGAN", route: item.route, note: "Dokumen PDF simulasi diarsipkan; tidak memiliki tanda tangan asli." });
          let result = signed;
          if (item.route === "FAKULTAS" && finalBytes) {
            await tx.facultyDispatch.create({ data: { documentId: signed.id, documentVersion: 1, sentAt: new Date(), recipientUnit: "SIMULASI Fakultas Teknik UNTAN", channel: "Simulasi", recordedById: admin.id, note: "Bukan pengiriman sungguhan." } });
            await transitionApplication(tx, { id: app.id, actorId: admin.id, role: "ADMIN_JURUSAN", step: "KIRIM_FAKULTAS", from: "PENGANTAR_FAKULTAS_SIAP", note: "Pengiriman fakultas disimulasikan." });
            result = await document(tx, { applicationId: app.id, kind: "HASIL_AKHIR_FAKULTAS", title: `${item.subject} — SIMULASI TANPA CAP`, issuer: "SIMULASI Fakultas Teknik UNTAN", officialNumber: "DEMO-FAK-002-TIDAK-RESMI", uploadedById: admin.id, stored: stored[2], bytes: finalBytes });
            await tx.agendaEntry.create({ data: { direction: "MASUK", documentId: result.id, documentVersion: 1, letterNumber: "DEMO-FAK-002-TIDAK-RESMI", agendaDate: new Date(), letterDate: new Date(), sender: "SIMULASI Fakultas Teknik UNTAN", recipient: "Jurusan Arsitektur UNTAN", subject: item.subject, recordedById: admin.id } });
            await transitionApplication(tx, { id: app.id, actorId: admin.id, role: "ADMIN_JURUSAN", step: "CATAT_HASIL_FAKULTAS", from: "DIKIRIM_KE_FAKULTAS", note: "Hasil fakultas simulasi diterima; tanpa cap asli." });
          }
          await tx.resultDelivery.create({ data: { documentId: result.id, documentVersion: 1, deliveredAt: new Date(), recipientName: applicant.name, channel: "DIGITAL", recordedById: admin.id, receivedAt: new Date(), receivedBy: applicant.name, confirmedById: applicant.id, note: "Penyerahan digital simulasi." } });
          await transitionApplication(tx, { id: app.id, actorId: admin.id, role: "ADMIN_JURUSAN", step: "SERAHKAN_HASIL", from: item.route === "JURUSAN" ? "SURAT_JURUSAN_SIAP" : "HASIL_FAKULTAS_DITERIMA", note: "Hasil simulasi tersedia untuk pemohon." });
          await transitionApplication(tx, { id: app.id, actorId: applicant.id, role: "PEMOHON", step: "KONFIRMASI_DIGITAL", from: "HASIL_TERSEDIA", note: "Penerimaan hasil simulasi dikonfirmasi." });
          return app.id;
        }, { timeout: 30000 });
        console.log(`Demo ${item.route}: ${item.tracking} /dashboard/pengajuan/${id}`);
      } catch (error) {
        await Promise.all(stored.map(file => removePrivate(file.location)));
        throw error;
      }
    }
  } finally { await db.$disconnect(); }
}

main().catch(error => { console.error(error instanceof Error ? error.message : "Seed demo gagal."); process.exitCode = 1; });
