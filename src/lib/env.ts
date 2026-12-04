import { z } from "zod";

const serverEnvSchema = z.object({
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required").optional(),
  AUTH_SECRET: z
    .string()
    .min(16, "AUTH_SECRET must be at least 16 characters long")
    .optional(),
  NEXTAUTH_URL: z.string().url().optional(),
  DEV_IN_MEMORY_DB: z.enum(["true", "false"]).optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).optional(),
});

export interface ValidatedEnv {
  MONGODB_URI: string;
  AUTH_SECRET: string;
  NEXTAUTH_URL: string;
  DEV_IN_MEMORY_DB: boolean;
  NODE_ENV: "development" | "test" | "production";
}

let cachedEnv: ValidatedEnv | null = null;

export function getEnv(): ValidatedEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const nodeEnv = parsed.data.NODE_ENV ?? "development";
  const devInMemory = parsed.data.DEV_IN_MEMORY_DB === "true";

  const mongodbUri = parsed.data.MONGODB_URI ?? "";
  if (!mongodbUri && !devInMemory && nodeEnv === "production") {
    throw new Error(
      "MONGODB_URI must be configured in production environment variables."
    );
  }

  const authSecret =
    parsed.data.AUTH_SECRET ??
    (nodeEnv === "production"
      ? (() => {
          throw new Error(
            "AUTH_SECRET must be configured in production environment variables."
          );
        })()
      : "shelfsense-local-dev-secret-change-in-production-2026");

  cachedEnv = {
    MONGODB_URI: mongodbUri,
    AUTH_SECRET: authSecret,
    NEXTAUTH_URL: parsed.data.NEXTAUTH_URL ?? "http://localhost:3000",
    DEV_IN_MEMORY_DB: devInMemory,
    NODE_ENV: nodeEnv,
  };

  return cachedEnv;
}

export function resetEnvCache() {
  cachedEnv = null;
}
