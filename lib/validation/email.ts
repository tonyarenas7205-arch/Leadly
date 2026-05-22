import { z } from "zod";

import { isValidDomain } from "@/lib/validation/domain";
import type { EmailVerificationResult } from "@/lib/types";

const PERSONAL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "hotmail.com",
  "outlook.com",
  "icloud.com",
  "me.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "live.com",
  "msn.com",
]);

const DISPOSABLE_DOMAINS = new Set([
  "10minutemail.com",
  "guerrillamail.com",
  "mailinator.com",
  "tempmail.com",
  "yopmail.com",
  "trashmail.com",
  "getnada.com",
  "sharklasers.com",
]);

const ROLE_LOCAL_PARTS = new Set([
  "admin",
  "billing",
  "contact",
  "hello",
  "help",
  "info",
  "noreply",
  "sales",
  "support",
]);

export const emailVerifySchema = z.object({
  email: z.email().max(254).transform((value) => value.toLowerCase()),
});

export function getEmailDomain(email: string) {
  return email.split("@")[1]?.toLowerCase() ?? "";
}

export function verifyEmailAddress(email: string): EmailVerificationResult {
  const lower = email.toLowerCase();
  const [localPart = "", domain = ""] = lower.split("@");
  const syntax = z.email().safeParse(lower).success;
  const domainFormat = Boolean(domain && isValidDomain(domain));
  const personalEmail = PERSONAL_DOMAINS.has(domain);
  const disposable = DISPOSABLE_DOMAINS.has(domain);

  if (!syntax || !domainFormat) {
    return {
      status: "invalid",
      confidence: 0.05,
      checks: {
        syntax,
        domain_format: domainFormat,
        personal_email: personalEmail,
        disposable,
      },
    };
  }

  if (disposable) {
    return {
      status: "invalid",
      confidence: 0.12,
      checks: {
        syntax,
        domain_format: domainFormat,
        personal_email: personalEmail,
        disposable,
      },
    };
  }

  if (personalEmail || ROLE_LOCAL_PARTS.has(localPart)) {
    return {
      status: "risky",
      confidence: personalEmail ? 0.38 : 0.58,
      checks: {
        syntax,
        domain_format: domainFormat,
        personal_email: personalEmail,
        disposable,
      },
    };
  }

  return {
    status: "valid",
    confidence: 0.86,
    checks: {
      syntax,
      domain_format: domainFormat,
      personal_email: personalEmail,
      disposable,
    },
  };
}
