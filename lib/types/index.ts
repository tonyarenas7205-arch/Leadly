export type PlanId = "free" | "starter" | "pro" | "agency";

export type EmailStatus = "verified" | "likely" | "risky" | "unknown";

export type Contact = {
  first_name: string;
  last_name: string;
  full_name: string;
  title: string;
  email: string;
  email_status: EmailStatus;
  confidence: number;
  sources: string[];
};

export type CompanySummary = {
  name: string;
  website: string;
};

export type DomainSearchResult = {
  domain: string;
  company: CompanySummary;
  contacts: Contact[];
};

export type EmailVerificationStatus = "valid" | "risky" | "invalid" | "unknown";

export type EmailVerificationResult = {
  status: EmailVerificationStatus;
  confidence: number;
  checks: {
    syntax: boolean;
    domain_format: boolean;
    personal_email: boolean;
    disposable: boolean;
  };
};

export type ApiKeyRecord = {
  id: string;
  user_id: string;
  key_prefix: string;
  name: string;
};
