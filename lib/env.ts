export class ConfigError extends Error {
  variable: string;

  constructor(variable: string) {
    super(`Missing required environment variable: ${variable}`);
    this.name = "ConfigError";
    this.variable = variable;
  }
}

export function getRequiredEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new ConfigError(name);
  }

  return value;
}

export function hasSupabaseEnv() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function hasSupabaseAdminEnv() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export function hasStripeCheckoutEnv() {
  return Boolean(
    process.env.STRIPE_SECRET_KEY &&
      process.env.STRIPE_STARTER_PRICE_ID &&
      process.env.STRIPE_PRO_PRICE_ID &&
      process.env.STRIPE_AGENCY_PRICE_ID,
  );
}

export function hasStripeSecretEnv() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function hasStripeWebhookEnv() {
  return Boolean(
    process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET,
  );
}

export function configErrorDetails(error: ConfigError) {
  if (process.env.NODE_ENV === "production") {
    return undefined;
  }

  return { missing: error.variable };
}

export function getAppUrl() {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL;
  }

  if (process.env.NODE_ENV === "production") {
    throw new ConfigError("NEXT_PUBLIC_APP_URL");
  }

  return "http://localhost:3000";
}
