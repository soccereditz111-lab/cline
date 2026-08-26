declare module "@cline/shared/storage" {
	export function resolveGlobalSettingsPath(): string
	export function resolveSessionDataDir(): string
	export function setDocumentsDir(dir: string | undefined): void
}
