import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assertPublicUrl, isBlockedAddress, PageFetchError } from "./fetch.ts";

describe("SSRF guard", () => {
  it("should block private, loopback, link-local and mapped IPs when checked", () => {
    const blocked = [
      "127.0.0.1",
      "127.8.9.10",
      "10.0.0.1",
      "172.16.0.1",
      "172.31.255.255",
      "192.168.1.1",
      "169.254.169.254",
      "0.0.0.0",
      "::1",
      "::",
      "fc00::1",
      "fd12:3456::1",
      "fe80::1",
      "::ffff:127.0.0.1",
      "::ffff:169.254.169.254",
    ];
    for (const ip of blocked) {
      assert.equal(isBlockedAddress(ip), true, `${ip} must be blocked`);
    }
  });

  it("should allow public IPs when checked", () => {
    for (const ip of ["8.8.8.8", "1.1.1.1", "172.32.0.1", "2606:4700::1111"]) {
      assert.equal(isBlockedAddress(ip), false, `${ip} must be allowed`);
    }
  });

  it("should block non-http(s) schemes when validating a URL", async () => {
    for (const url of [
      "ftp://example.com/file",
      "file:///etc/passwd",
      "javascript:alert(1)",
      "data:text/html,hi",
    ]) {
      await assert.rejects(
        () => assertPublicUrl(url),
        (error: unknown) =>
          error instanceof PageFetchError && error.code === "blocked_url",
      );
    }
  });

  it("should block loopback hosts before connecting when validating a URL", async () => {
    for (const url of [
      "http://127.0.0.1:3000/",
      "http://localhost/",
      "http://169.254.169.254/latest/meta-data/",
      "http://[::1]/",
      "http://[fc00::1]/",
      "http://10.0.0.1/",
      "http://192.168.0.1/",
    ]) {
      await assert.rejects(
        () => assertPublicUrl(url),
        (error: unknown) =>
          error instanceof PageFetchError && error.code === "blocked_url",
      );
    }
  });
});
