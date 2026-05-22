import type { ContactProvider } from "@/lib/providers/contactProvider";
import { companyNameFromDomain } from "@/lib/validation/domain";
import type { Contact } from "@/lib/types";

const PEOPLE = [
  ["Sarah", "Miller", "Marketing Director"],
  ["Daniel", "Chen", "VP Sales"],
  ["Priya", "Shah", "Head of People"],
  ["Marcus", "Reed", "Revenue Operations Manager"],
  ["Elena", "Garcia", "Partnerships Lead"],
  ["Noah", "Kim", "Product Marketing Manager"],
  ["Amara", "Johnson", "Talent Acquisition Lead"],
  ["Owen", "Patel", "Customer Success Director"],
  ["Maya", "Robinson", "Growth Manager"],
  ["Luca", "Moretti", "Business Development Lead"],
] as const;

function confidenceForIndex(index: number) {
  return Number((0.91 - index * 0.025).toFixed(2));
}

function buildContact(
  domain: string,
  entry: (typeof PEOPLE)[number],
  index: number,
): Contact {
  const [firstName, lastName, title] = entry;

  return {
    first_name: firstName,
    last_name: lastName,
    full_name: `${firstName} ${lastName}`,
    title,
    email: `${firstName}.${lastName}@${domain}`.toLowerCase(),
    email_status: index < 2 ? "verified" : "likely",
    confidence: confidenceForIndex(index),
    sources: ["mock_provider"],
  };
}

export const mockProvider: ContactProvider = {
  name: "mock_provider",
  async searchDomain({ domain, limit }) {
    const companyName = companyNameFromDomain(domain);
    const contacts = PEOPLE.slice(0, limit).map((entry, index) =>
      buildContact(domain, entry, index),
    );

    return {
      domain,
      company: {
        name: companyName,
        website: `https://${domain}`,
      },
      contacts,
    };
  },
};
