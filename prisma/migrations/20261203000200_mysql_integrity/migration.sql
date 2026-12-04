-- MySQL 8.4 constraints beyond Prisma's schema language.
ALTER TABLE `users` ADD CONSTRAINT `users_academic_identity_check` CHECK (
  (`role` = 'PEMOHON' AND `applicantType` IS NOT NULL AND (
    (`applicantType` = 'MAHASISWA' AND `nim` IS NOT NULL AND TRIM(`nim`) <> '' AND `nip` IS NULL AND `studyProgram` IS NOT NULL AND TRIM(`studyProgram`) <> '')
    OR (`applicantType` = 'DOSEN' AND `nip` IS NOT NULL AND TRIM(`nip`) <> '' AND `nim` IS NULL AND `academicUnit` IS NOT NULL AND TRIM(`academicUnit`) <> '')
  )) OR (`role` <> 'PEMOHON' AND `applicantType` IS NULL AND `nim` IS NULL)
);
ALTER TABLE `letter_types` ADD CONSTRAINT `letter_types_requirements_array_check` CHECK (JSON_TYPE(`requirements`) = 'ARRAY');
ALTER TABLE `applications` ADD CONSTRAINT `applications_data_object_check` CHECK (JSON_TYPE(`specificData`) = 'OBJECT');
ALTER TABLE `applications` ADD CONSTRAINT `applications_route_status_check` CHECK (
  (`route` = 'FAKULTAS' OR `status` NOT IN ('PENGANTAR_FAKULTAS_SIAP','DIKIRIM_KE_FAKULTAS','DITERIMA_FAKULTAS','DIPROSES_FAKULTAS','HASIL_FAKULTAS_DITERIMA'))
  AND (`route` = 'JURUSAN' OR `status` <> 'SURAT_JURUSAN_SIAP')
);
ALTER TABLE `documents` ADD CONSTRAINT `documents_number_issuer_check` CHECK (`officialNumber` IS NULL OR (`issuer` IS NOT NULL AND TRIM(`issuer`) <> '' AND TRIM(`officialNumber`) <> ''));
ALTER TABLE `document_versions` ADD CONSTRAINT `document_versions_metadata_check` CHECK (`version` > 0 AND `sizeBytes` > 0 AND CHAR_LENGTH(`sha256`) = 64 AND TRIM(`storageBucket`) <> '' AND TRIM(`storageKey`) <> '');
ALTER TABLE `status_history` ADD CONSTRAINT `status_history_change_check` CHECK ((`fromStatus` IS NULL AND `toStatus` = 'DIAJUKAN') OR (`fromStatus` IS NOT NULL AND `fromStatus` <> `toStatus`));
CREATE UNIQUE INDEX `status_history_one_initial_entry` ON `status_history` ((CASE WHEN `fromStatus` IS NULL THEN `applicationId` ELSE NULL END));
ALTER TABLE `faculty_dispatches` ADD CONSTRAINT `faculty_dispatches_receipt_check` CHECK (
  (`receiptConfirmedAt` IS NULL AND `receivedBy` IS NULL AND `receiptEvidence` IS NULL AND `receiptRecordedById` IS NULL AND `receiptRecordedAt` IS NULL)
  OR (`receiptConfirmedAt` IS NOT NULL AND `receiptConfirmedAt` >= `sentAt` AND `receiptRecordedById` IS NOT NULL AND `receiptRecordedAt` IS NOT NULL AND `receiptEvidence` IS NOT NULL AND TRIM(`receiptEvidence`) <> '')
);
