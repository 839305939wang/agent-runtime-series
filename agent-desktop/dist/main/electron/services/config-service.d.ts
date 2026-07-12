import type { AppConfig } from "../../shared/types.js";
export declare class ConfigService {
    private configPath;
    constructor(dataDir?: string);
    get(): Promise<AppConfig>;
    update(input: Partial<AppConfig>): Promise<AppConfig>;
}
