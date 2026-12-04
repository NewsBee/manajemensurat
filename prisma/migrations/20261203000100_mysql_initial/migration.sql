-- CreateTable
CREATE TABLE `users` (
    `id` CHAR(36) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `role` ENUM('PEMOHON', 'ADMIN_JURUSAN', 'KETUA_JURUSAN') NOT NULL,
    `applicantType` ENUM('MAHASISWA', 'DOSEN') NULL,
    `nim` VARCHAR(191) NULL,
    `nip` VARCHAR(191) NULL,
    `studyProgram` VARCHAR(191) NULL,
    `academicUnit` VARCHAR(191) NULL,
    `passwordHash` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    UNIQUE INDEX `users_nim_key`(`nim`),
    UNIQUE INDEX `users_nip_key`(`nip`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `letter_types` (
    `id` CHAR(36) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NOT NULL,
    `requirements` JSON NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `letter_types_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `applications` (
    `id` CHAR(36) NOT NULL,
    `trackingNumber` CHAR(36) NOT NULL,
    `applicantId` CHAR(36) NOT NULL,
    `letterTypeId` CHAR(36) NOT NULL,
    `subject` VARCHAR(191) NOT NULL,
    `destination` VARCHAR(191) NOT NULL,
    `specificData` JSON NOT NULL,
    `route` ENUM('JURUSAN', 'FAKULTAS') NOT NULL,
    `status` ENUM('DRAF', 'DIAJUKAN', 'VERIFIKASI_ADMIN', 'PERLU_PERBAIKAN_PEMOHON', 'PENYUSUNAN_DRAF', 'PEMERIKSAAN_KETUA', 'PERLU_REVISI_DRAF', 'MENUNGGU_TANDA_TANGAN', 'SURAT_JURUSAN_SIAP', 'PENGANTAR_FAKULTAS_SIAP', 'DIKIRIM_KE_FAKULTAS', 'DITERIMA_FAKULTAS', 'DIPROSES_FAKULTAS', 'HASIL_FAKULTAS_DITERIMA', 'SELESAI', 'DITOLAK', 'DIBATALKAN') NOT NULL DEFAULT 'DRAF',
    `submittedAt` DATETIME(3) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `applications_trackingNumber_key`(`trackingNumber`),
    INDEX `applications_applicantId_submittedAt_idx`(`applicantId`, `submittedAt`),
    INDEX `applications_status_submittedAt_idx`(`status`, `submittedAt`),
    INDEX `applications_letterTypeId_idx`(`letterTypeId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `documents` (
    `id` CHAR(36) NOT NULL,
    `applicationId` CHAR(36) NULL,
    `kind` ENUM('SURAT_PENGAJUAN_ASLI', 'LAMPIRAN_PENDUKUNG', 'DRAF', 'SURAT_JURUSAN_DITANDATANGANI', 'PENGANTAR_FAKULTAS_DITANDATANGANI', 'HASIL_AKHIR_FAKULTAS') NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `issuer` VARCHAR(191) NULL,
    `officialNumber` VARCHAR(191) NULL,
    `letterDate` DATE NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `documents_applicationId_kind_idx`(`applicationId`, `kind`),
    INDEX `documents_issuer_officialNumber_idx`(`issuer`, `officialNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `document_versions` (
    `id` CHAR(36) NOT NULL,
    `documentId` CHAR(36) NOT NULL,
    `version` INTEGER NOT NULL,
    `originalFileName` VARCHAR(191) NOT NULL,
    `mimeType` VARCHAR(191) NOT NULL,
    `sizeBytes` BIGINT NOT NULL,
    `sha256` VARCHAR(64) NOT NULL,
    `storageBucket` VARCHAR(191) NOT NULL,
    `storageKey` VARCHAR(191) NOT NULL,
    `uploadedById` CHAR(36) NOT NULL,
    `uploadedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `note` VARCHAR(191) NULL,

    INDEX `document_versions_uploadedById_idx`(`uploadedById`),
    UNIQUE INDEX `document_versions_documentId_version_key`(`documentId`, `version`),
    UNIQUE INDEX `document_versions_storageBucket_storageKey_key`(`storageBucket`, `storageKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `agenda_entries` (
    `id` CHAR(36) NOT NULL,
    `agendaNumber` INTEGER NOT NULL AUTO_INCREMENT,
    `direction` ENUM('MASUK', 'KELUAR') NOT NULL,
    `documentId` CHAR(36) NOT NULL,
    `documentVersion` INTEGER NOT NULL,
    `letterNumber` VARCHAR(191) NULL,
    `agendaDate` DATE NOT NULL,
    `letterDate` DATE NULL,
    `sender` VARCHAR(191) NOT NULL,
    `recipient` VARCHAR(191) NOT NULL,
    `subject` VARCHAR(191) NOT NULL,
    `recordedById` CHAR(36) NOT NULL,
    `recordedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `agenda_entries_agendaNumber_key`(`agendaNumber`),
    INDEX `agenda_entries_direction_agendaDate_idx`(`direction`, `agendaDate`),
    INDEX `agenda_entries_documentId_documentVersion_idx`(`documentId`, `documentVersion`),
    INDEX `agenda_entries_recordedById_idx`(`recordedById`),
    UNIQUE INDEX `agenda_entries_direction_documentId_key`(`direction`, `documentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `status_history` (
    `id` CHAR(36) NOT NULL,
    `applicationId` CHAR(36) NOT NULL,
    `fromStatus` ENUM('DRAF', 'DIAJUKAN', 'VERIFIKASI_ADMIN', 'PERLU_PERBAIKAN_PEMOHON', 'PENYUSUNAN_DRAF', 'PEMERIKSAAN_KETUA', 'PERLU_REVISI_DRAF', 'MENUNGGU_TANDA_TANGAN', 'SURAT_JURUSAN_SIAP', 'PENGANTAR_FAKULTAS_SIAP', 'DIKIRIM_KE_FAKULTAS', 'DITERIMA_FAKULTAS', 'DIPROSES_FAKULTAS', 'HASIL_FAKULTAS_DITERIMA', 'SELESAI', 'DITOLAK', 'DIBATALKAN') NULL,
    `toStatus` ENUM('DRAF', 'DIAJUKAN', 'VERIFIKASI_ADMIN', 'PERLU_PERBAIKAN_PEMOHON', 'PENYUSUNAN_DRAF', 'PEMERIKSAAN_KETUA', 'PERLU_REVISI_DRAF', 'MENUNGGU_TANDA_TANGAN', 'SURAT_JURUSAN_SIAP', 'PENGANTAR_FAKULTAS_SIAP', 'DIKIRIM_KE_FAKULTAS', 'DITERIMA_FAKULTAS', 'DIPROSES_FAKULTAS', 'HASIL_FAKULTAS_DITERIMA', 'SELESAI', 'DITOLAK', 'DIBATALKAN') NOT NULL,
    `changedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actorId` CHAR(36) NOT NULL,
    `note` VARCHAR(191) NULL,
    `visibility` ENUM('INTERNAL', 'PEMOHON') NOT NULL DEFAULT 'INTERNAL',

    INDEX `status_history_applicationId_changedAt_idx`(`applicationId`, `changedAt`),
    INDEX `status_history_actorId_idx`(`actorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `faculty_dispatches` (
    `id` CHAR(36) NOT NULL,
    `documentId` CHAR(36) NOT NULL,
    `documentVersion` INTEGER NOT NULL,
    `sentAt` DATETIME(3) NOT NULL,
    `recipientUnit` VARCHAR(191) NOT NULL,
    `channel` VARCHAR(191) NOT NULL,
    `externalReference` VARCHAR(191) NULL,
    `recordedById` CHAR(36) NOT NULL,
    `recordedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `note` VARCHAR(191) NULL,
    `receiptConfirmedAt` DATETIME(3) NULL,
    `receivedBy` VARCHAR(191) NULL,
    `receiptEvidence` VARCHAR(191) NULL,
    `receiptRecordedById` CHAR(36) NULL,
    `receiptRecordedAt` DATETIME(3) NULL,

    INDEX `faculty_dispatches_documentId_documentVersion_idx`(`documentId`, `documentVersion`),
    INDEX `faculty_dispatches_recordedById_idx`(`recordedById`),
    INDEX `faculty_dispatches_receiptRecordedById_idx`(`receiptRecordedById`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `result_deliveries` (
    `id` CHAR(36) NOT NULL,
    `documentId` CHAR(36) NOT NULL,
    `documentVersion` INTEGER NOT NULL,
    `deliveredAt` DATETIME(3) NOT NULL,
    `recipientName` VARCHAR(191) NOT NULL,
    `channel` VARCHAR(191) NOT NULL,
    `evidenceReference` VARCHAR(191) NULL,
    `recordedById` CHAR(36) NOT NULL,
    `recordedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `note` VARCHAR(191) NULL,

    INDEX `result_deliveries_documentId_documentVersion_idx`(`documentId`, `documentVersion`),
    INDEX `result_deliveries_recordedById_idx`(`recordedById`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `applications` ADD CONSTRAINT `applications_applicantId_fkey` FOREIGN KEY (`applicantId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `applications` ADD CONSTRAINT `applications_letterTypeId_fkey` FOREIGN KEY (`letterTypeId`) REFERENCES `letter_types`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `documents` ADD CONSTRAINT `documents_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `applications`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `document_versions` ADD CONSTRAINT `document_versions_documentId_fkey` FOREIGN KEY (`documentId`) REFERENCES `documents`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `document_versions` ADD CONSTRAINT `document_versions_uploadedById_fkey` FOREIGN KEY (`uploadedById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `agenda_entries` ADD CONSTRAINT `agenda_entries_documentId_fkey` FOREIGN KEY (`documentId`) REFERENCES `documents`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `agenda_entries` ADD CONSTRAINT `agenda_entries_documentId_documentVersion_fkey` FOREIGN KEY (`documentId`, `documentVersion`) REFERENCES `document_versions`(`documentId`, `version`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `agenda_entries` ADD CONSTRAINT `agenda_entries_recordedById_fkey` FOREIGN KEY (`recordedById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `status_history` ADD CONSTRAINT `status_history_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `applications`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `status_history` ADD CONSTRAINT `status_history_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `faculty_dispatches` ADD CONSTRAINT `faculty_dispatches_documentId_fkey` FOREIGN KEY (`documentId`) REFERENCES `documents`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `faculty_dispatches` ADD CONSTRAINT `faculty_dispatches_documentId_documentVersion_fkey` FOREIGN KEY (`documentId`, `documentVersion`) REFERENCES `document_versions`(`documentId`, `version`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `faculty_dispatches` ADD CONSTRAINT `faculty_dispatches_recordedById_fkey` FOREIGN KEY (`recordedById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `faculty_dispatches` ADD CONSTRAINT `faculty_dispatches_receiptRecordedById_fkey` FOREIGN KEY (`receiptRecordedById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `result_deliveries` ADD CONSTRAINT `result_deliveries_documentId_fkey` FOREIGN KEY (`documentId`) REFERENCES `documents`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `result_deliveries` ADD CONSTRAINT `result_deliveries_documentId_documentVersion_fkey` FOREIGN KEY (`documentId`, `documentVersion`) REFERENCES `document_versions`(`documentId`, `version`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `result_deliveries` ADD CONSTRAINT `result_deliveries_recordedById_fkey` FOREIGN KEY (`recordedById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;
