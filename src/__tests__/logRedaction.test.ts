/**
 * Field redaction for JSON log lines so secrets never hit stdout.
 */

import { redactSensitiveLogFields } from "../logging";

describe("redactSensitiveLogFields", () => {
  it("passes through safe keys unchanged", () => {
    const out = redactSensitiveLogFields({
      deliveryId: "d-1",
      subscriberId: "sub-9",
      outcome: "sent",
    });
    expect(out).toEqual({
      deliveryId: "d-1",
      subscriberId: "sub-9",
      outcome: "sent",
    });
  });

  it("masks secret-like keys case-insensitively", () => {
    const out = redactSensitiveLogFields({
      webhookSigningSecret: "abc",
      SECRET_REF: "vault/key",
    });
    expect(out).toEqual({
      webhookSigningSecret: "[redacted]",
      SECRET_REF: "[redacted]",
    });
  });

  it("masks token-bearing keys", () => {
    const out = redactSensitiveLogFields({
      bearerToken: "t",
      id_token_hint: "x",
    });
    expect(out).toEqual({
      bearerToken: "[redacted]",
      id_token_hint: "[redacted]",
    });
  });

  it("masks password fields", () => {
    const out = redactSensitiveLogFields({
      password: "hunter2",
      userPassword: "nope",
    });
    expect(out).toEqual({
      password: "[redacted]",
      userPassword: "[redacted]",
    });
  });

  it("masks authorization headers", () => {
    const out = redactSensitiveLogFields({
      authorization: "Basic abc",
      ProxyAuthorization: "Bearer x",
    });
    expect(out).toEqual({
      authorization: "[redacted]",
      ProxyAuthorization: "[redacted]",
    });
  });

  it("returns undefined for undefined input", () => {
    expect(redactSensitiveLogFields(undefined)).toBeUndefined();
  });

  it("returns empty object for empty input", () => {
    expect(redactSensitiveLogFields({})).toEqual({});
  });

  it("keeps numeric counters even when adjacent keys are sensitive", () => {
    const out = redactSensitiveLogFields({
      attempts: 3,
      lastError: "timeout",
      signingSecret: "shh",
    });
    expect(out).toEqual({
      attempts: 3,
      lastError: "timeout",
      signingSecret: "[redacted]",
    });
  });

  it("treats substrings anywhere in the key name", () => {
    const out = redactSensitiveLogFields({
      queueName: "visible",
      my_secret_stash: "hide",
    });
    expect(out).toEqual({
      queueName: "visible",
      my_secret_stash: "[redacted]",
    });
  });
});
