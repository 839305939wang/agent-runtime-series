import path from "node:path";
import { describe, expect, it } from "vitest";
import { SkillLoader } from "./skill-loader.js";
describe("SkillLoader", () => {
    it("loads the researcher skill", async () => {
        const loader = new SkillLoader(path.resolve("skills"));
        const skill = await loader.load("researcher");
        expect(skill.name).toBe("researcher");
        expect(skill.instructions).toContain("Researcher");
    });
});
