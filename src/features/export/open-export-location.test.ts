import { describe, expect, it } from "vitest";
import { exportedFilePath } from "./open-export-location";

describe("exportedFilePath", () => {
  it("joins POSIX export directories with the bundle entry file", () => {
    expect(
      exportedFilePath("/tmp/rocket-fc/kicad", "rocket-fc.kicad_pro")
    ).toBe("/tmp/rocket-fc/kicad/rocket-fc.kicad_pro");
  });

  it("joins Windows export directories with the bundle entry file", () => {
    expect(
      exportedFilePath("C:\\Users\\J\\rocket-fc\\kicad", "rocket-fc.kicad_pro")
    ).toBe("C:\\Users\\J\\rocket-fc\\kicad\\rocket-fc.kicad_pro");
  });
});
