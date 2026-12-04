-- AlterTable
ALTER TABLE `applications` MODIFY `subject` VARCHAR(250) NOT NULL,
    MODIFY `destination` VARCHAR(250) NOT NULL;

-- AlterTable
ALTER TABLE `documents` MODIFY `title` VARCHAR(250) NOT NULL;

-- AlterTable
ALTER TABLE `agenda_entries` MODIFY `subject` VARCHAR(250) NOT NULL;

-- AlterTable
ALTER TABLE `status_history` MODIFY `note` TEXT NULL;

-- CreateTable
CREATE TABLE `letterhead_config` (
    `id` INTEGER NOT NULL,
    `heading` VARCHAR(250) NOT NULL DEFAULT 'CONTOH - BUKAN KOP RESMI',
    `addressLine` VARCHAR(250) NULL,
    `updatedById` CHAR(36) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `letter_drafts` (
    `id` CHAR(36) NOT NULL,
    `applicationId` CHAR(36) NOT NULL,
    `version` INTEGER NOT NULL,
    `recipient` VARCHAR(250) NOT NULL,
    `subject` VARCHAR(250) NOT NULL,
    `body` TEXT NOT NULL,
    `closing` TEXT NOT NULL,
    `status` ENUM('DISUSUN', 'DIPERIKSA', 'PERLU_REVISI', 'DISETUJUI') NOT NULL DEFAULT 'DISUSUN',
    `createdById` CHAR(36) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `reviewedById` CHAR(36) NULL,
    `reviewedAt` DATETIME(3) NULL,
    `reviewNote` TEXT NULL,

    INDEX `letter_drafts_applicationId_status_idx`(`applicationId`, `status`),
    UNIQUE INDEX `letter_drafts_applicationId_version_key`(`applicationId`, `version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `letter_drafts` ADD CONSTRAINT `letter_drafts_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `applications`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `letter_drafts` ADD CONSTRAINT `letter_drafts_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `letter_drafts` ADD CONSTRAINT `letter_drafts_reviewedById_fkey` FOREIGN KEY (`reviewedById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
