import type { DomainSearchResult } from "@/lib/types";

export type DomainSearchInput = {
  domain: string;
  limit: number;
};

export interface ContactProvider {
  name: string;
  searchDomain(input: DomainSearchInput): Promise<DomainSearchResult>;
}
