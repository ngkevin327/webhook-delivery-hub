export interface HealthReport {
  ok: boolean;
  /** True when SNS topic is unset or SNS probe succeeds. */
  awsSidecarOk: boolean;
  checks: {
    redis: boolean;
    postgres: boolean;
    sns: boolean;
    sqsDepth: number | null;
  };
}
