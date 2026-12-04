-- AlterTable
ALTER TABLE `agenda_entries` ADD COLUMN `requestKey` CHAR(36) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `agenda_entries_requestKey_key` ON `agenda_entries`(`requestKey`);
