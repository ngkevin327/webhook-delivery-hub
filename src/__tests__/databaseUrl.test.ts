/**
 * Postgres URL helper used when opening the shared pool.
 *
 * These tests stay free of real TCP so CI can run without a database.
 * They only assert string composition rules for libpq-style URLs.
 */

import { databaseUrlWithApplicationName } from "../db/pool";

describe("databaseUrlWithApplicationName", () => {
  it("appends application_name when absent", () => {
    const u = databaseUrlWithApplicationName(
      "postgres://u:p@127.0.0.1:5432/db"
    );
    expect(u).toContain("application_name=reliable_webhooks");
    expect(u.indexOf("?")).toBeGreaterThan(-1);
  });

  it("uses ampersand when query already present", () => {
    const u = databaseUrlWithApplicationName(
      "postgres://u:p@127.0.0.1:5432/db?ssl=true"
    );
    expect(u).toContain("&application_name=");
    expect(u).toContain("ssl=true");
  });

  it("does not double-append when set", () => {
    const base =
      "postgres://u:p@127.0.0.1:5432/db?application_name=custom";
    expect(databaseUrlWithApplicationName(base)).toBe(base);
  });

  it("encodes non-ascii names safely", () => {
    const u = databaseUrlWithApplicationName(
      "postgres://u:p@127.0.0.1/db",
      "名"
    );
    expect(u).toContain("application_name=%");
  });

  it("preserves credentials and host when appending", () => {
    const u = databaseUrlWithApplicationName(
      "postgres://user:secret@db.internal:5432/webhooks"
    );
    expect(u).toContain("user:secret@");
    expect(u).toContain("db.internal:5432");
  });

  it("allows custom application name override", () => {
    const u = databaseUrlWithApplicationName(
      "postgres://u:p@127.0.0.1/db",
      "worker_only"
    );
    expect(u).toContain("application_name=worker_only");
  });

  it("handles jdbc-style urls with query params", () => {
    const u = databaseUrlWithApplicationName(
      "postgres://u:p@127.0.0.1:5432/db?currentSchema=public&sslmode=disable"
    );
    expect(u).toContain("currentSchema=public");
    expect(u).toContain("application_name=");
  });

  it("keeps only one application_name assignment", () => {
    const u = databaseUrlWithApplicationName(
      "postgres://u:p@127.0.0.1/db?application_name=already_set"
    );
    const matches = u.match(/application_name=/g);
    expect(matches ? matches.length : 0).toBe(1);
  });

  it("supports bracketed IPv6 hosts", () => {
    const u = databaseUrlWithApplicationName(
      "postgres://u:p@[::1]:5432/webhooks"
    );
    expect(u).toContain("[::1]:5432");
    expect(u).toContain("application_name=reliable_webhooks");
  });

  it("appends after multiple existing query keys", () => {
    const u = databaseUrlWithApplicationName(
      "postgres://u:p@host/db?connect_timeout=5&options=-c%20search_path%3Dapp"
    );
    expect(u).toContain("connect_timeout=5");
    expect(u).toContain("application_name=");
    expect(u.split("&").length).toBeGreaterThanOrEqual(3);
  });

  it("treats application_name substring in password as already set", () => {
    const base =
      "postgres://u:application_name=bad@127.0.0.1:5432/db";
    expect(databaseUrlWithApplicationName(base)).toBe(base);
  });

  it("uses default name when second arg omitted", () => {
    expect(
      databaseUrlWithApplicationName("postgres://u:p@h/db")
    ).toContain("application_name=reliable_webhooks");
  });
});
