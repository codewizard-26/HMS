import nodemailer from "nodemailer";
import { z } from "zod";
export type Purpose = "verify" | "reset";
export type Mailer = (
  email: string,
  purpose: Purpose,
  code: string,
) => Promise<void>;
declare module "fastify" {
  interface FastifyInstance {
    mailer: Mailer | null;
  }
}

export function smtpMailer(): Mailer | null {
  const { SMTP_HOST, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env;
  if (!SMTP_HOST && !SMTP_USER && !SMTP_PASSWORD && !SMTP_FROM) return null;
  const settings = z
    .object({
      SMTP_HOST: z.string().trim().min(1),
      SMTP_PORT: z.coerce.number().int().positive().max(65535),
      SMTP_USER: z.string().min(1),
      SMTP_PASSWORD: z.string().min(1),
      SMTP_FROM: z.email(),
    })
    .safeParse(process.env);
  if (!settings.success)
    throw Error(
      "Complete the SMTP settings or leave email delivery unconfigured.",
    );
  const config = settings.data;
  const transport = nodemailer.createTransport({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure: config.SMTP_PORT === 465,
    requireTLS: true,
    auth: { user: config.SMTP_USER, pass: config.SMTP_PASSWORD },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  return async (email, purpose, code) => {
    const action =
      purpose === "verify" ? "Verify your email" : "Reset your password";
    await transport.sendMail({
      from: config.SMTP_FROM,
      to: email,
      subject: "Haven · " + action,
      text:
        action +
        " using this one-time code in Haven. It expires in 20 minutes.\n\n" +
        code +
        "\n\nIf you did not request this, ignore this email. Never share this code.",
    });
  };
}
