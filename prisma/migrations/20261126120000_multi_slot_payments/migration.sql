-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Booking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "startAt" DATETIME NOT NULL,
    "endAt" DATETIME NOT NULL,
    "seat" INTEGER,
    "amountPaise" INTEGER NOT NULL,
    "paymentId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "holdExpiresAt" DATETIME,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Booking_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Booking_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Booking_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
-- Backfill: link each booking to its (previously one-to-one) payment.
INSERT INTO "new_Booking" ("amountPaise", "code", "createdAt", "customerId", "endAt", "holdExpiresAt", "id", "notes", "placeId", "seat", "startAt", "status", "updatedAt", "paymentId") SELECT "amountPaise", "code", "createdAt", "customerId", "endAt", "holdExpiresAt", "id", "notes", "placeId", "seat", "startAt", "status", "updatedAt", (SELECT "id" FROM "Payment" WHERE "Payment"."bookingId" = "Booking"."id") FROM "Booking";
DROP TABLE "Booking";
ALTER TABLE "new_Booking" RENAME TO "Booking";
CREATE UNIQUE INDEX "Booking_code_key" ON "Booking"("code");
CREATE INDEX "Booking_customerId_idx" ON "Booking"("customerId");
CREATE INDEX "Booking_paymentId_idx" ON "Booking"("paymentId");
CREATE INDEX "Booking_status_idx" ON "Booking"("status");
CREATE INDEX "Booking_startAt_idx" ON "Booking"("startAt");
CREATE UNIQUE INDEX "Booking_placeId_startAt_seat_key" ON "Booking"("placeId", "startAt", "seat");
CREATE TABLE "new_Payment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "razorpayOrderId" TEXT NOT NULL,
    "razorpayPaymentId" TEXT,
    "razorpaySignature" TEXT,
    "amountPaise" INTEGER NOT NULL,
    "refundedPaise" INTEGER NOT NULL DEFAULT 0,
    "razorpayRefundId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'CREATED',
    "paidAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
-- Backfill: the payment's customer is the customer of the booking it belonged to.
INSERT INTO "new_Payment" ("amountPaise", "createdAt", "id", "paidAt", "razorpayOrderId", "razorpayPaymentId", "razorpayRefundId", "razorpaySignature", "refundedPaise", "status", "updatedAt", "customerId") SELECT "amountPaise", "createdAt", "id", "paidAt", "razorpayOrderId", "razorpayPaymentId", "razorpayRefundId", "razorpaySignature", "refundedPaise", "status", "updatedAt", (SELECT "customerId" FROM "Booking" WHERE "Booking"."id" = "Payment"."bookingId") FROM "Payment";
DROP TABLE "Payment";
ALTER TABLE "new_Payment" RENAME TO "Payment";
CREATE UNIQUE INDEX "Payment_razorpayOrderId_key" ON "Payment"("razorpayOrderId");
CREATE UNIQUE INDEX "Payment_razorpayPaymentId_key" ON "Payment"("razorpayPaymentId");
CREATE INDEX "Payment_customerId_idx" ON "Payment"("customerId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

