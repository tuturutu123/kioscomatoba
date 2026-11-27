-- Revoca tokens emitidos antes de un cambio de password, rol o 2FA.
ALTER TABLE "User" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;
