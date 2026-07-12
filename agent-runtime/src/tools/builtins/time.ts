import { Tool } from "../tool.js";

export const getCurrentTimeTool: Tool = {
  name: "get_current_time",
  description: "Get the current time in the local timezone. Returns the local time, timezone name, UTC offset, and UTC time.",
  risk: "low",
  parameters: {
    type: "object",
    properties: {},
    additionalProperties: false
  },
  async execute() {
    const now = new Date();
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const offsetMinutes = -now.getTimezoneOffset();
    const offsetHours = Math.floor(Math.abs(offsetMinutes) / 60);
    const offsetSign = offsetMinutes >= 0 ? "+" : "-";
    const utcOffset = `UTC${offsetSign}${String(offsetHours).padStart(2, "0")}:${String(Math.abs(offsetMinutes) % 60).padStart(2, "0")}`;

    return {
      local: now.toLocaleString(),
      iso_local: now.getFullYear() +
        "-" + String(now.getMonth() + 1).padStart(2, "0") +
        "-" + String(now.getDate()).padStart(2, "0") +
        "T" + String(now.getHours()).padStart(2, "0") +
        ":" + String(now.getMinutes()).padStart(2, "0") +
        ":" + String(now.getSeconds()).padStart(2, "0"),
      timezone,
      utc_offset: utcOffset,
      utc: now.toISOString()
    };
  }
};
