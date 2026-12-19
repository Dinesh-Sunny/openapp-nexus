import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertPublicUrl,
  createSafeLookup,
  isBlockedAddress,
  PageFetchError,
  type Resolver,
} from "./fetch.ts";

const publicResolver: Resolver = async () => [
  { address: "93.184.216.34", family: 4 },
];

describe("SSRF guard", () => {
  it("should block non-unicast IPv4 and IPv6 ranges when checked", () => {
    const blocked = [
      "127.0.0.1",
      "127.8.9.10",
      "10.0.0.1",
      "172.16.0.1",
      "172.31.255.255",
      "192.168.1.1",
      "169.254.169.254",
      "0.0.0.0",
      "100.64.0.1",
      "198.18.0.1",
      "224.0.0.1",
      "255.255.255.255",
      "::1",
      "::",
      "fc00::1",
      "fd12:3456::1",
      "fe80::1",
      "fe80::1",
      "ff02::1",
      "::ffff:127.0.0.1",
      "::ffff:169.254.169.254",
      "::127.0.0.1",
      "::7f00:1",
      "64:ff9b::1",
      "2002::1",
      "2001:db8::1",
    ];
    for (const ip of blocked) {
      assert.equal(isBlockedAddress(ip), true, `${ip} must be blocked`);
    }
  });

  it("should allow global unicast IPs when checked", () => {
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
        () => assertPublicUrl(url, publicResolver),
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
        () => assertPublicUrl(url, publicResolver),
        (error: unknown) =>
          error instanceof PageFetchError && error.code === "blocked_url",
      );
    }
  });

  it("should block a redirect target that resolves to a private address when followed", async () => {
    const rebindingResolver: Resolver = async (host) =>
      host === "metadata.internal"
        ? [{ address: "169.254.169.254", family: 4 }]
        : [{ address: "93.184.216.34", family: 4 }];
    const target = new URL(
      "http://metadata.internal/latest/meta-data/",
      "https://example.com/shop",
    ).toString();
    await assert.rejects(
      () => assertPublicUrl(target, rebindingResolver),
      (error: unknown) =>
        error instanceof PageFetchError && error.code === "blocked_url",
    );
  });

  it("should reject a rebinding DNS answer at connect time when the lookup runs", async () => {
    const rebindingResolver: Resolver = async () => [
      { address: "10.0.0.5", family: 4 },
    ];
    const lookup = createSafeLookup(rebindingResolver);
    const error = await new Promise<unknown>((resolve) => {
      lookup("shop.example", { all: false }, (lookupError) => {
        resolve(lookupError);
      });
    });
    assert.ok(error instanceof PageFetchError);
    assert.equal(error.code, "blocked_url");
  });

  it("should pin the validated public address when the lookup runs", async () => {
    const lookup = createSafeLookup(publicResolver);
    const result = await new Promise<{
      error: unknown;
      address: unknown;
    }>((resolve) => {
      lookup("shop.example", { all: false }, (lookupError, address) => {
        resolve({ error: lookupError, address });
      });
    });
    assert.equal(result.error, null);
    assert.equal(result.address, "93.184.216.34");
  });
});
