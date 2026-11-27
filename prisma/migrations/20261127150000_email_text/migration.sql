-- Plain-text version of each email (sent alongside the HTML).
ALTER TABLE "EmailOutbox" ADD COLUMN "text" TEXT NOT NULL DEFAULT '';
