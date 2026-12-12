import {
  clearPlaygroundState,
  createInitialProgress,
  readModuleState,
  readPlaygroundProgress,
  writeModuleState,
  writePlaygroundProgress,
} from "../lib/playgrounds/state";

const modules = [{ id: "m1" }, { id: "m2" }];

function isCartState(value: unknown): value is { items: string[] } {
  return (
    typeof value === "object" &&
    value !== null &&
    Array.isArray((value as { items?: unknown }).items)
  );
}

describe("playground progress state", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("round-trips progress", () => {
    const progress = {
      ...createInitialProgress(),
      currentModuleId: "m1",
      completedModuleIds: ["m1"],
    };
    writePlaygroundProgress("proj", "pg", progress);
    const read = readPlaygroundProgress("proj", "pg", modules);
    expect(read?.currentModuleId).toBe("m1");
    expect(read?.completedModuleIds).toEqual(["m1"]);
  });

  it("isolates state between playgrounds", () => {
    writePlaygroundProgress("proj", "pg-a", {
      ...createInitialProgress(),
      completedModuleIds: ["m1"],
    });
    writePlaygroundProgress("proj", "pg-b", createInitialProgress());
    expect(
      readPlaygroundProgress("proj", "pg-a", modules)?.completedModuleIds,
    ).toEqual(["m1"]);
    expect(
      readPlaygroundProgress("proj", "pg-b", modules)?.completedModuleIds,
    ).toEqual([]);
  });

  it("drops completed ids for modules that no longer exist", () => {
    writePlaygroundProgress("proj", "pg", {
      ...createInitialProgress(),
      currentModuleId: "ghost",
      completedModuleIds: ["m1", "ghost"],
    });
    const read = readPlaygroundProgress("proj", "pg", modules);
    expect(read?.completedModuleIds).toEqual(["m1"]);
    expect(read?.currentModuleId).toBeNull();
  });

  it("recovers from corrupt payloads", () => {
    window.localStorage.setItem(
      "pu-playground-progress:proj:pg",
      "{not json",
    );
    expect(readPlaygroundProgress("proj", "pg", modules)).toBeNull();
    window.localStorage.setItem(
      "pu-playground-progress:proj:pg",
      JSON.stringify({ version: 999, completedModuleIds: "nope" }),
    );
    expect(readPlaygroundProgress("proj", "pg", modules)).toBeNull();
  });

  it("clears all state for a playground", () => {
    writePlaygroundProgress("proj", "pg", createInitialProgress());
    writeModuleState("proj", "pg", "m1", { items: ["a"] });
    clearPlaygroundState("proj", "pg", ["m1", "m2"]);
    expect(readPlaygroundProgress("proj", "pg", modules)).toBeNull();
    expect(
      readModuleState("proj", "pg", "m1", isCartState),
    ).toBeNull();
  });
});

describe("playground module state", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("round-trips module state", () => {
    writeModuleState("proj", "pg", "m1", { items: ["a", "b"] });
    expect(readModuleState("proj", "pg", "m1", isCartState)).toEqual({
      items: ["a", "b"],
    });
  });

  it("rejects state failing the validator", () => {
    writeModuleState("proj", "pg", "m1", { wrong: true });
    expect(readModuleState("proj", "pg", "m1", isCartState)).toBeNull();
  });

  it("rejects oversized payloads", () => {
    const huge = { items: ["x".repeat(70 * 1024)] };
    writeModuleState("proj", "pg", "m1", huge);
    expect(
      readModuleState("proj", "pg", "m1", isCartState),
    ).toBeNull();
  });

  it("rejects corrupt JSON", () => {
    window.localStorage.setItem(
      "pu-playground-state:proj:pg:m1",
      "{bad",
    );
    expect(readModuleState("proj", "pg", "m1", isCartState)).toBeNull();
  });
});
