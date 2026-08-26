import { describe, expect, it } from "vitest";
import type { UserInstructionConfigWatcher } from "../../extensions/config/user-instruction-config-loader";
import {
	listEnabledRulesFromWatcher,
	mergeRulesForSystemPrompt,
	setRuleEnablementOverride,
} from "./rules";

describe("setRuleEnablementOverride", () => {
	it("excludes rules by file path, on top of frontmatter enablement", () => {
		const record = (name: string, disabled?: boolean) => ({
			type: "rule" as const,
			id: name,
			filePath: `/rules/${name}.md`,
			item: { name, disabled, instructions: "x", frontmatter: {} },
		});
		const snapshot = new Map([
			["a", record("a")],
			["b", record("b", true)],
		]);
		const watcher = {
			getSnapshot: () => snapshot,
		} as unknown as UserInstructionConfigWatcher;
		const enabledNames = () =>
			listEnabledRulesFromWatcher(watcher).map((r) => r.name);

		try {
			setRuleEnablementOverride((filePath) => filePath !== "/rules/a.md");
			expect(enabledNames()).toEqual([]);
			// The override cannot resurrect the frontmatter-disabled "b".
			setRuleEnablementOverride(() => true);
			expect(enabledNames()).toEqual(["a"]);
		} finally {
			setRuleEnablementOverride(undefined);
		}
		expect(enabledNames()).toEqual(["a"]);
	});
});

describe("mergeRulesForSystemPrompt", () => {
	it("returns additional rules when watcher rules are absent", () => {
		expect(mergeRulesForSystemPrompt(undefined, "inline rules")).toBe(
			"inline rules",
		);
	});

	it("returns watcher rules when inline rules are absent", () => {
		expect(mergeRulesForSystemPrompt("watcher rules", undefined)).toBe(
			"watcher rules",
		);
	});

	it("appends inline rules after watcher rules", () => {
		expect(mergeRulesForSystemPrompt("watcher rules", "inline rules")).toBe(
			"watcher rules\n\ninline rules",
		);
	});
});
