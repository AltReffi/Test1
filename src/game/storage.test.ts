import { describe, expect, it, vi } from "vitest";
import { saveJson } from "./storage";

describe("saveJson", () => {
  it("melder, om værdien blev gemt", async () => {
    const setItem = vi.fn().mockResolvedValue(undefined);
    expect(await saveJson({ setItem }, "k", { a: 1 })).toBe(true);
    expect(setItem).toHaveBeenCalledWith("k", '{"a":1}');
  });

  it("melder fejl i stedet for at sluge den, både ved afvist promise og ved kast", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await saveJson({ setItem: () => Promise.reject(new Error("fuld")) }, "k", 1)).toBe(false);
    const kaster = () => {
      throw new Error("fuld");
    };
    expect(await saveJson({ setItem: kaster }, "k", 1)).toBe(false);
    warn.mockRestore();
  });
});
