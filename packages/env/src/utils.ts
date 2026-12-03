import type { HasServerConfig } from "./types";

function isStringTrue(str: string | undefined): boolean {
  return str?.toLocaleUpperCase() === "TRUE";
}

/**
 * Retrieve an environment variable value from the window object
 */
export const getRuntimeVariable = (name: string): string | undefined => {
  if (typeof window === "undefined") return undefined;
  const windowWithConfig = window as unknown as HasServerConfig;
  // oxlint-disable-next-line no-underscore-dangle
  return windowWithConfig.__SERVER_CONFIG__?.get(name);
};

/**
 * Retrieve an environment variable value from the window object with error if missing
 */
export const getRuntimeVariableNotNull = (name: string): string => {
  const runtimeVariable = getRuntimeVariable(name);
  if (runtimeVariable) {
    return runtimeVariable;
  }

  // oxlint-disable-next-line no-console
  console.error(`Missing mandatory runtime variable: ${name}`);
  return " ";
};

/**
 * A convenience function for runtime variable feature flags
 */
export const checkFeatureFlag = (name: string): boolean => {
  // We use isStringTrue here because an ENV variable which is left undefined may show up as a runtime variable as a string (eg "false" or "(none)") instead of false or undefined.
  return isStringTrue(getRuntimeVariable(name));
};

/**
 * A convenience function which makes explicit all expected feature flags.
 */
export const getFeatureFlags = () => ({
  authInAppMigration: checkFeatureFlag("FEATURE_AUTH_IN_APP_MIGRATION"),
  disableClMigration: checkFeatureFlag("FEATURE_DISABLE_CL_MIGRATION"),
  careerExperience: checkFeatureFlag("FEATURE_CAREER_EXPERIENCE"),
  jobAlerts: checkFeatureFlag("FEATURE_JOB_ALERTS"),
  jobAlerts2: checkFeatureFlag("FEATURE_JOB_ALERTS_2"),
  jobPosterPolicyCompliance: checkFeatureFlag(
    "FEATURE_JOB_POSTER_POLICY_COMPLIANCE",
  ),
});

export type FeatureFlags = ReturnType<typeof getFeatureFlags>;
