import type { SkillSummary } from "../../shared/types.js";
export declare class SkillService {
    private skills;
    list(): Promise<SkillSummary[]>;
    get(name: string): Promise<SkillSummary>;
    save(skill: SkillSummary): Promise<SkillSummary>;
}
