import { describe, expect, it } from "vitest";

import { hostAddress, isRootAddress } from "./address";

describe("isRootAddress", () => {
  it.each(["example.co.ke", "www.example.co.ke", "Example.co.ke", "example.co.ke:443"])(
    "knows the product's own address: %s",
    address => expect(isRootAddress(address, "example.co.ke")).toBe(true),
  );

  // Each of these belongs to a host, to nobody, or to somebody else. The API
  // answers for them; taking one for the root would show the product's page.
  it.each([
    "serenity.example.co.ke",
    "www.serenity.example.co.ke",
    "notexample.co.ke",
    "example.co.ke.evil.test",
    "",
    null,
  ])("does not take another for it: %j", address =>
    expect(isRootAddress(address, "example.co.ke")).toBe(false));
});

describe("hostAddress", () => {
  it.each([
    ["example.co.ke", "serenity.example.co.ke"],
    ["www.example.co.ke", "serenity.example.co.ke"],
    ["former-name.example.co.ke", "serenity.example.co.ke"],
    ["example.co.ke:3000", "serenity.example.co.ke:3000"],
    // Only the port is taken from it: the header is the visitor's to write.
    ["evil.test:3000", "serenity.example.co.ke:3000"],
  ])("from %s", (address, expected) =>
    expect(hostAddress("serenity", address, "example.co.ke")).toBe(expected));
});
