CREATE TABLE `push_devices` (
  `id` CHAR(36) NOT NULL,
  `userId` CHAR(36) NOT NULL,
  `fid` VARCHAR(255) NOT NULL,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `push_devices_fid_key`(`fid`),
  INDEX `push_devices_userId_isActive_idx`(`userId`, `isActive`),
  PRIMARY KEY (`id`),
  CONSTRAINT `push_devices_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `push_events` (
  `id` CHAR(36) NOT NULL,
  `eventKey` VARCHAR(100) NOT NULL,
  `userId` CHAR(36) NOT NULL,
  `applicationId` CHAR(36) NOT NULL,
  `title` VARCHAR(120) NOT NULL,
  `body` VARCHAR(250) NOT NULL,
  `attempts` INTEGER NOT NULL DEFAULT 0,
  `nextAttemptAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `sentAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `push_events_eventKey_key`(`eventKey`),
  INDEX `push_events_sentAt_nextAttemptAt_idx`(`sentAt`, `nextAttemptAt`),
  PRIMARY KEY (`id`),
  CONSTRAINT `push_events_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
