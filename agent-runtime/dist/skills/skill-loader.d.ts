import { Skill } from "./skill.js";
export declare class SkillLoader {
    private rootDir;
    constructor(rootDir?: string);
    load(name: string): Promise<Skill>;
    list(): Promise<string[]>;
}
