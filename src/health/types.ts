export interface HealthReport {
  ok: boolean;
  /** True when SNS topic is unset or SNS probe succeeds. */
  awsSidecarOk: boolean;
  /**
   * Optional release/build label (SERVICE_VERSION) for support tickets.
   */
  serviceVersion: string | null;
  checks: {
    redis: boolean;
    postgres: boolean;
    sns: boolean;
    sqsDepth: number | null;
  };
}
