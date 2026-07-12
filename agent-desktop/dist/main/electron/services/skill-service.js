export class SkillService {
    skills = [
        {
            name: "researcher",
            description: "Research and fact-checking skill",
            instructions: "# Researcher Skill\n\nRules:\n- Prefer verified facts.\n- Separate facts from assumptions.\n- Mention uncertainty clearly.",
            allowedTools: ["get_current_time", "read_file", "mcp__search_docs"]
        },
        {
            name: "coder",
            description: "Code review and implementation skill",
            instructions: "# Coder Skill\n\nRules:\n- Inspect relevant files.\n- Make small testable changes.\n- Run verification when possible.",
            allowedTools: ["get_current_time", "read_file", "add_numbers", "multiply_numbers", "mcp__search_docs"]
        },
        {
            name: "writer",
            description: "Structured technical writing assistant",
            instructions: "# Writer Skill\n\nRules:\n- Use clear headings.\n- Keep examples practical.\n- Avoid vague claims.",
            allowedTools: ["get_current_time", "mcp__search_docs"]
        }
    ];
    async list() {
        return this.skills;
    }
    async get(name) {
        const skill = this.skills.find((item) => item.name === name);
        if (!skill)
            throw new Error(`Unknown skill: ${name}`);
        return skill;
    }
    async save(skill) {
        const index = this.skills.findIndex((item) => item.name === skill.name);
        if (index >= 0)
            this.skills[index] = skill;
        else
            this.skills.push(skill);
        return skill;
    }
}
