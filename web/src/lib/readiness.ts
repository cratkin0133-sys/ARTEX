import type { Company, LLMProfile, Settings } from "@/lib/types";

export interface ReadinessInput {
  profiles: Pick<LLMProfile, "id" | "is_default" | "name">[];
  companies: Pick<Company, "scope">[];
  settings: Pick<Settings, "traffic_capture">;
  llmConfigured: boolean;
}

export interface ReadinessSummary {
  llm: {
    ready: boolean;
    activeProfileName: string;
  };
  scope: {
    ready: boolean;
    companyCount: number;
    ruleCount: number;
  };
  trafficCapture: boolean;
  requiredStepsComplete: boolean;
  completedStepCount: number;
  totalStepCount: number;
}

export function authorizedScopeRuleCount(company: Pick<Company, "scope">): number {
  return (company.scope ?? []).filter((rule) => rule.kind !== "keyword").length;
}

export function deriveReadiness(input: ReadinessInput): ReadinessSummary {
  const activeProfile = input.profiles.find((profile) => profile.is_default);
  const scopedCompanies = input.companies.filter((company) => authorizedScopeRuleCount(company) > 0);
  const ruleCount = scopedCompanies.reduce((total, company) => total + authorizedScopeRuleCount(company), 0);
  const llmReady = input.llmConfigured;
  const scopeReady = ruleCount > 0;
  const completedStepCount = Number(llmReady) + Number(scopeReady) + Number(input.settings.traffic_capture);

  return {
    llm: {
      ready: llmReady,
      activeProfileName: activeProfile?.name ?? "",
    },
    scope: {
      ready: scopeReady,
      companyCount: scopedCompanies.length,
      ruleCount,
    },
    trafficCapture: input.settings.traffic_capture,
    requiredStepsComplete: llmReady && scopeReady,
    completedStepCount,
    totalStepCount: 3,
  };
}
