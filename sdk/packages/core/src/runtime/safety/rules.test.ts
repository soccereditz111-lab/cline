import { describe, expect, it } from "vitest";
import type {
	RuleConfig,
	UserInstructionConfigWatcher,
} from "../../extensions/config/user-instruction-config-loader";
import {
	listEnabledRulesFromWatcher,
	mergeRulesForSystemPrompt,
	setRuleEnablementOverride,
} from "./rules";

function makeWatcher(
	records: Array<{ filePath: string; rule: RuleConfig }>,
): UserInstructionConfigWatcher {
	const snapshot = new Map(
		records.map(({ filePath, rule }) => [
			rule.name,
			{ type: "rule" as const, id: rule.name, filePath, item: rule },
		]),
	);
	return {
		getSnapshot: () => snapshot,
	} as unknown as UserInstructionConfigWatcher;
}

describe("listEnabledRulesFromWatcher", () => {
	const watcher = makeWatcher([
		{
			filePath: "/docs/Cline/Rules/alpha.md",
			rule: { name: "alpha", instructions: "a", frontmatter: {} },
		},
		{
			filePath: "/repo/.clinerules/beta.md",
			rule: { name: "beta", instructions: "b", frontmatter: {} },
		},
		{
			filePath: "/repo/.clinerules/gamma.md",
			rule: {
				name: "gamma",
				disabled: true,
				instructions: "c",
				frontmatter: {},
			},
		},
	]);

	it("applies the host enablement override by file path, on top of frontmatter", () => {
		try {
			setRuleEnablementOverride(
				(filePath) => filePath !== "/repo/.clinerules/beta.md",
			);
			expect(listEnabledRulesFromWatcher(watcher).map((r) => r.name)).toEqual([
				"alpha",
			]);
			// The override cannot resurrect a frontmatter-disabled rule.
			setRuleEnablementOverride(() => true);
			expect(listEnabledRulesFromWatcher(watcher).map((r) => r.name)).toEqual([
				"alpha",
				"beta",
			]);
		} finally {
			setRuleEnablementOverride(undefined);
		}
		expect(listEnabledRulesFromWatcher(watcher).map((r) => r.name)).toEqual([
			"alpha",
			"beta",
		]);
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
