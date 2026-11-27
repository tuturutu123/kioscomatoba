import { authenticator } from "otplib";

export function generateTotpSecret() {
  return authenticator.generateSecret();
}

export function verifyTotp(secret: string, token: string) {
  return authenticator.verify({ token, secret });
}

export function totpKeyUri(secret: string, email: string) {
  return authenticator.keyuri(email, "Kiosco Matoba 24HS", secret);
}
