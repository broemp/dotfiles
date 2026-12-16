/**
 * Hides superseded model versions from /model and Ctrl+P.
 * Within a family (claude-sonnet, claude-opus, ...) only the highest version stays,
 * e.g. claude-sonnet-5-4 is dropped when claude-sonnet-5-5 exists;
 * gpt-6-sol and gpt-6.1-sol are dropped when gpt-6.2-sol exists.
 * Implemented by re-registering the provider with a filtered model list
 * (reversible: pi.unregisterProvider restores the built-ins).
 * Env LATEST_MODELS_ALL=1 disables the filter.
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const PROVIDERS = ["anthropic", "openai-codex"];

function parse(id: string): { family: string; version: number[] } {
	// version tokens: "5", "5.5", "4" (1-2 digit groups); dates (4+ digits) and "latest" are ignored
	const isVer = (p: string) => /^\d{1,2}(\.\d{1,2})*$/.test(p);
	const parts = id.split("-").filter((p) => p !== "latest" && !/^\d{4,8}$/.test(p));
	const version = parts.filter(isVer).flatMap((p) => p.split(".").map(Number));
	const family = parts.filter((p) => !isVer(p)).join("-");
	return { family, version };
}

function cmp(a: number[], b: number[]): number {
	for (let i = 0; i < Math.max(a.length, b.length); i++) {
		const d = (a[i] ?? 0) - (b[i] ?? 0);
		if (d) return d;
	}
	return 0;
}

export default function (pi: ExtensionAPI) {
	pi.on("session_start", async (_e, ctx) => {
		if (process.env.LATEST_MODELS_ALL === "1") return;
		const all = ctx.modelRegistry.getAll();
		for (const provider of PROVIDERS) {
			const models = all.filter((m) => m.provider === provider);
			const best = new Map<string, number[]>();
			for (const m of models) {
				const { family, version } = parse(m.id);
				const cur = best.get(family);
				if (!cur || cmp(version, cur) > 0) best.set(family, version);
			}
			const keep = models.filter((m) => {
				const { family, version } = parse(m.id);
				return cmp(version, best.get(family)!) === 0;
			});
			if (keep.length === models.length || keep.length === 0) continue;
			pi.registerProvider(provider, { models: keep as never });
		}
	});
}
