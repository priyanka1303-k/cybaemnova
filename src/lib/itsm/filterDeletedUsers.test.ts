import { describe, it, expect } from "vitest";
import { isDeletedUser, filterActiveUsers } from "./filterDeletedUsers";

const active = { id: "1", full_name: "Alice", email: "alice@acme.com" };
const deletedByName = { id: "2", full_name: "[Deleted User]", email: "old@acme.com" };
const deletedByEmail = { id: "3", full_name: "Bob", email: "deleted_abc@removed.local" };
const nullish = { id: "4", full_name: null, email: null };

describe("isDeletedUser", () => {
  it("flags profiles named [Deleted User]", () => {
    expect(isDeletedUser(deletedByName)).toBe(true);
  });
  it("flags profiles with @removed.local email", () => {
    expect(isDeletedUser(deletedByEmail)).toBe(true);
  });
  it("returns false for active profiles", () => {
    expect(isDeletedUser(active)).toBe(false);
  });
  it("returns false for null/empty profile fields", () => {
    expect(isDeletedUser(nullish)).toBe(false);
    expect(isDeletedUser(null)).toBe(false);
    expect(isDeletedUser(undefined)).toBe(false);
  });
});

describe("filterActiveUsers", () => {
  it("removes deleted users by name and email markers", () => {
    const result = filterActiveUsers([active, deletedByName, deletedByEmail, nullish]);
    expect(result.map((r) => r.id)).toEqual(["1", "4"]);
  });

  it("handles null/undefined input", () => {
    expect(filterActiveUsers(null)).toEqual([]);
    expect(filterActiveUsers(undefined)).toEqual([]);
  });

  it("simulates autocomplete search filtering — deleted users never surface", () => {
    const users = [
      { id: "a", full_name: "Alice Admin", email: "alice@x.com" },
      { id: "b", full_name: "[Deleted User]", email: "deleted_1@removed.local" },
      { id: "c", full_name: "Alicia Zhang", email: "alicia@x.com" },
      { id: "d", full_name: "Deleted Person", email: "person@removed.local" },
    ];
    const query = "ali";
    const results = filterActiveUsers(users).filter((u) =>
      (u.full_name || "").toLowerCase().includes(query) ||
      (u.email || "").toLowerCase().includes(query)
    );
    expect(results.map((r) => r.id)).toEqual(["a", "c"]);
    expect(results.some((r) => r.full_name === "[Deleted User]")).toBe(false);
    expect(results.some((r) => (r.email || "").endsWith("@removed.local"))).toBe(false);
  });
});
