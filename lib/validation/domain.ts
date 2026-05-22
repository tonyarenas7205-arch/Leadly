import { z } from "zod";

const DOMAIN_REGEX =
  /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export const domainSearchSchema = z.object({
  domain: z.string().trim().min(1, "Domain is required."),
  limit: z.number().int().min(1).max(50).optional().default(10),
});

export function normalizeDomain(input: string) {
  let domain = input.trim().toLowerCase();

  domain = domain.replace(/^https?:\/\//, "");
  domain = domain.split("/")[0] ?? domain;
  domain = domain.split("?")[0] ?? domain;
  domain = domain.split("#")[0] ?? domain;
  domain = domain.replace(/^www\./, "");

  if (!DOMAIN_REGEX.test(domain)) {
    throw new Error("Enter a valid company domain, such as example.com.");
  }

  return domain;
}

export function isValidDomain(domain: string) {
  return DOMAIN_REGEX.test(domain);
}

export function companyNameFromDomain(domain: string) {
  const base = domain.split(".")[0] || domain;

  return base
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}
