-- AlterTable
ALTER TABLE `orders` ADD COLUMN `filled_at` DATETIME(3) NULL,
    ADD COLUMN `limit_price` DECIMAL(30, 4) NULL,
    ADD COLUMN `status` ENUM('PENDING', 'FILLED', 'CANCELLED') NOT NULL DEFAULT 'FILLED',
    ADD COLUMN `type` ENUM('MARKET', 'LIMIT') NOT NULL DEFAULT 'MARKET',
    MODIFY `price` DECIMAL(30, 4) NULL,
    MODIFY `amount` DECIMAL(30, 4) NULL;

-- CreateIndex
CREATE INDEX `orders_status_idx` ON `orders`(`status`);
