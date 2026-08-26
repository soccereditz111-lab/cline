import type {
	RuleConfig,
	UserInstructionConfigWatcher,
} from "../../extensions/config/user-instruction-config-loader";

export function isRuleEnabled(rule: RuleConfig): boolean {
	return rule.disabled !== true;
}

let RULE_ENABLEMENT_OVERRIDE: ((ruleFilePath: string) => boolean) | undefined;

/**
 * Host override applied on top of frontmatter enablement when composing the
 * system prompt, keyed by the rule's file path (e.g. the VS Code Rules tab
 * toggles). Returning `false` excludes the rule. Evaluated on every prompt
 * composition, so changes take effect on the next turn.
 */
export function setRuleEnablementOverride(
	override: ((ruleFilePath: string) => boolean) | undefined,
): void {
	RULE_ENABLEMENT_OVERRIDE = override;
}

export function formatRulesForSystemPrompt(
	rules: ReadonlyArray<RuleConfig>,
): string {
	if (rules.length === 0) {
		return "";
	}

	const renderedRules = rules
		.map((rule) => `## ${rule.name}\n${rule.instructions}`)
		.join("\n\n");
	return `\n\n# Rules\n${renderedRules}`;
}

export function mergeRulesForSystemPrompt(
	primaryRules?: string,
	additionalRules?: string,
): string | undefined {
	const primary = primaryRules?.trim();
	const additional = additionalRules?.trim();
	if (primary && additional) {
		return `${primary}\n\n${additional}`;
	}
	return primary || additional || undefined;
}

export function listEnabledRulesFromWatcher(
	watcher: UserInstructionConfigWatcher,
): RuleConfig[] {
	const snapshot = watcher.getSnapshot("rule");
	return [...snapshot.values()]
		.filter(
			(record) =>
				isRuleEnabled(record.item as RuleConfig) &&
				RULE_ENABLEMENT_OVERRIDE?.(record.filePath) !== false,
		)
		.map((record) => record.item as RuleConfig)
		.sort((a, b) => a.name.localeCompare(b.name));
}

export function loadRulesForSystemPromptFromWatcher(
	watcher: UserInstructionConfigWatcher,
): string {
	return formatRulesForSystemPrompt(listEnabledRulesFromWatcher(watcher));
}
