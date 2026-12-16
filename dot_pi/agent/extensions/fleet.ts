/**
 * fleet: Manager -> Lead -> worker hierarchy on herdr Desktop (herdr-core / `hc`).
 *
 * Replaces pi-herdsman for Desktop terminals (Herdsman only understands the legacy HERDR_* env).
 *
 *   manager (your main pi session, no fleet_role label)  -> may spawn: lead
 *   lead    (ONE ticket, ONE worktree, long-lived)        -> may spawn: scout implementer generalist reviewer
 *   workers (short-lived, one task)                       -> may spawn helpers: scout generalist
 *   helpers (depth 3) are leaves.
 *
 * Roles are hc templates (~/.config/herdr-core/templates/<role>.md). Hierarchy = hc parent/child terminals
 * (children end when their parent ends, except leads which use --outlive-parent). Labels fleet_* make the tree
 * readable for Pixel HQ mods. Guardrails enforced here: allowed child roles, max depth, one live lead per ticket,
 * single writer per cwd, only owners may send to / stop their children.
 */
import { Type } from "typebox";
import { execFile } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const WORKTREE_ROOT = join(homedir(), ".herdr/worktrees");
const MAX_DEPTH = 3; // manager 0, lead 1, worker 2, helper 3 (leaf)
const ALLOWED: Record<string, string[]> = {
	manager: ["lead"],
	lead: ["scout", "implementer", "generalist", "reviewer"],
	implementer: ["scout", "generalist"],
	generalist: ["scout", "generalist"],
	reviewer: ["scout"],
	scout: [],
};
const WRITERS = new Set(["implementer", "generalist"]);
const TICKET = /^[A-Z][A-Z0-9]{1,9}-\d{1,7}$/;

function hc(args: string[], timeout = 60_000, signal?: AbortSignal): Promise<string> {
	return new Promise((res, rej) => {
		execFile("hc", args, { timeout, signal, maxBuffer: 8 * 1024 * 1024 }, (err, stdout, stderr) => {
			if (err) rej(new Error(`hc ${args.slice(0, 2).join(" ")} failed: ${(stderr || stdout || err.message).trim().slice(0, 800)}`));
			else res(stdout);
		});
	});
}
const hcJson = async (args: string[], timeout?: number, signal?: AbortSignal) => JSON.parse(await hc([...args, "--json"], timeout, signal));

type Term = { address: string; name: string | null; cwd: string; parent: string | null; state: string; labels: Record<string, string>; status?: { state?: string } };

async function me(): Promise<{ id: string; role: string; depth: number; term: Term }> {
	const id = process.env.HC_TERMINAL_ID;
	if (!id) throw new Error("fleet needs herdr Desktop (HC_TERMINAL_ID not set).");
	const term = (await hcJson(["get", id])) as Term;
	const role = term.labels?.fleet_role ?? "manager";
	const depth = Number(term.labels?.fleet_depth ?? 0);
	return { id, role, depth, term };
}

async function live(): Promise<Term[]> {
	const r = await hcJson(["ls"]);
	const base = (Array.isArray(r) ? r : r.terminals ?? []) as any[];
	// `hc ls` omits labels; fetch them for template-launched (fleet) terminals only.
	return Promise.all(base.map(async (t) => (t.template ? ((await hcJson(["get", t.address]).catch(() => t)) as Term) : (t as Term))));
}

async function assertOwned(self: { id: string; role: string }, target: string): Promise<Term> {
	const t = (await hcJson(["get", target])) as Term;
	if (!t.labels?.fleet_role) throw new Error(`${target} is not a fleet agent.`);
	if (self.role !== "manager" && t.parent !== self.id) throw new Error(`${target} is not your direct child; only its owner may do that.`);
	return t;
}

function appDo(cmd: string, args: unknown, timeout = 20_000): Promise<any> {
	return new Promise((res, rej) => {
		execFile("herdr-app", ["do", cmd, JSON.stringify(args)], { timeout }, (err, stdout, stderr) => {
			if (err) rej(new Error(`herdr-app do ${cmd} failed: ${(stderr || stdout || err.message).trim().slice(0, 400)}`));
			else { try { res(JSON.parse(stdout)); } catch { res({}); } }
		});
	});
}

const text = (t: string, details: unknown = {}) => ({ content: [{ type: "text" as const, text: t }], details });

export default function (pi: any) {
	pi.registerTool({
		name: "fleet_spawn",
		label: "Fleet Spawn",
		description:
			"Start a fleet agent as a hc child terminal from a role template. Manager may start `lead` (needs ticket + cwd = the ticket worktree from ticket_worktree). " +
			"Lead may start scout/implementer/generalist/reviewer. Workers may start scout/generalist helpers (leaf at depth 3). " +
			"Give a complete, self-contained task with exact scope; the agent does not see your conversation. Only one writer (implementer/generalist) per cwd at a time.",
		parameters: Type.Object({
			role: Type.String({ description: "lead | scout | implementer | generalist | reviewer" }),
			task: Type.String({ description: "Self-contained task text" }),
			name: Type.Optional(Type.String({ description: "Unique name, a-z 0-9 - _ (<=32). Default: <role>-<n>" })),
			cwd: Type.Optional(Type.String({ description: "Working dir. Lead: required, must be a worktree under ~/.herdr/worktrees. Others: default your cwd" })),
			ticket: Type.Optional(Type.String({ description: "Jira key, required for lead (e.g. PROJ-123)" })),
			title: Type.Optional(Type.String({ description: "Short task name (<=32 chars) shown on the Engineering Floor, e.g. 'fix flag parsing'. Default: first line of task." })),
		}),
		async execute(_id: string, p: any, signal?: AbortSignal) {
			const self = await me();
			const allowed = ALLOWED[self.role] ?? [];
			if (!allowed.includes(p.role)) throw new Error(`A ${self.role} may not start a '${p.role}'. Allowed: ${allowed.join(", ") || "none (leaf)"}.`);
			const depth = self.depth + 1;
			if (depth > MAX_DEPTH) throw new Error(`Max fleet depth ${MAX_DEPTH} reached; do the work yourself.`);
			const all = await live();
			let cwd = p.cwd ? resolve(p.cwd) : process.cwd();
			if (!existsSync(cwd)) throw new Error(`cwd does not exist: ${cwd}`);
			let ticket = (p.ticket ?? self.term.labels?.fleet_ticket ?? "").toUpperCase();

			if (p.role === "lead") {
				if (!TICKET.test(ticket)) throw new Error("lead needs a valid ticket key, e.g. PROJ-123.");
				if (!cwd.startsWith(WORKTREE_ROOT + "/")) throw new Error(`lead cwd must be a ticket worktree under ${WORKTREE_ROOT} (use ticket_worktree first).`);
				if (all.some((t) => t.labels?.fleet_role === "lead" && t.labels?.fleet_ticket === ticket)) throw new Error(`A live lead for ${ticket} already exists.`);
				if (all.some((t) => t.labels?.fleet_role === "lead" && t.labels?.fleet_cwd === cwd)) throw new Error(`Worktree ${cwd} already belongs to a live lead (one station = one lead = one worktree).`);
			}
			if (WRITERS.has(p.role) && all.some((t) => WRITERS.has(t.labels?.fleet_role ?? "") && t.labels?.fleet_cwd === cwd))
				throw new Error(`Single-writer rule: a writer is already active in ${cwd}. Wait for it or use another worktree.`);

			const n = all.filter((t) => t.labels?.fleet_role === p.role).length + 1;
			const name = (p.name ?? (p.role === "lead" ? `lead-${ticket.toLowerCase()}` : `${p.role}-${n}`)).toLowerCase();
			if (!/^[a-z0-9_-]{1,32}$/.test(name)) throw new Error("name must be 1-32 chars of a-z 0-9 - _");

			const footer =
				`\n\n[fleet] You are a ${p.role}${ticket ? ` for ${ticket}` : ""} (depth ${depth}), owner is terminal ${self.id}. ` +
				`When done or stuck, call fleet_report with a concise result (long output: write a file, report its path). Stay within your scope.`;
			// Optional untracked per-role context (e.g. company workflow rules): ~/.config/herdr-core/local/<role>.md
			let overlay = "";
			try {
				const f = join(homedir(), ".config", "herdr-core", "local", `${p.role}.md`);
				if (existsSync(f)) overlay = `\n\n[local context]\n${readFileSync(f, "utf8").trim()}`;
			} catch {}
			const args = ["run", "--bg", "--name", name, "--cwd", cwd, "--label", `fleet_role=${p.role}`, "--label", `fleet_depth=${depth}`, "--label", `fleet_cwd=${cwd}`];
			if (ticket) args.push("--label", `fleet_ticket=${ticket}`);
			const taskName = String(p.title ?? p.task).split("\n")[0].replace(/\s+/g, " ").trim().slice(0, 40);
			if (taskName) args.push("--label", `fleet_task=${taskName}`);
			if (p.role === "lead") args.push("--outlive-parent");
			let station = "";
			let shell: string | undefined;
			if (p.role === "lead") {
				// Each lead owns its own station (herdr space) named after the ticket; the lead terminal is adopted into it via herdr.* labels.
				try {
					const sp = await appDo("space.new", { name: ticket, folder: cwd, focus: false });
					if (sp.space && sp.tab) {
						args.push("--label", `herdr.space=${sp.space}`, "--label", `herdr.tab=${sp.tab}`);
						shell = sp.terminal;
						station = ` Station '${ticket}' created.`;
					}
				} catch (e: any) {
					station = ` (no station: ${e.message})`;
				}
			}
			args.push(p.role, p.task + footer + overlay);
			let out: any;
			try {
				out = await hcJson(args, 90_000, signal);
			} catch (e) {
				if (shell) await appDo("space.close", { id: args[args.indexOf(args.find((a) => a.startsWith("herdr.space=")) as string)].split("=")[1] }).catch(() => {});
				throw e;
			}
			if (shell) await appDo("terminal.kill", { terminal: shell }).catch(() => {});
			return text(`Started ${p.role} '${name}' (depth ${depth}) in ${cwd}.${station}\n${JSON.stringify(out.first_message ?? out).slice(0, 400)}`, out);
		},
	});

	pi.registerTool({
		name: "fleet_status",
		label: "Fleet Status",
		description: "Show the live fleet tree: address, name, role, ticket, state, status, cwd.",
		parameters: Type.Object({}),
		async execute() {
			const ts = (await live()).filter((t) => t.labels?.fleet_role);
			if (!ts.length) return text("No fleet agents running.");
			const kids = (id: string | null) => ts.filter((t) => (t.parent ?? null) === id);
			const lines: string[] = [];
			const walk = (parent: string | null, ind: string) => {
				for (const t of kids(parent)) {
					lines.push(`${ind}${t.address} ${t.name ?? ""} [${t.labels.fleet_role}${t.labels.fleet_ticket ? " " + t.labels.fleet_ticket : ""}] ${t.state}/${(t.status as any)?.state ?? t.status ?? "?"} ${t.cwd}`);
					walk(t.address, ind + "  ");
				}
			};
			walk(null, "");
			const addrs = new Set(ts.map((t) => t.address));
			for (const t of ts.filter((t) => t.parent && !addrs.has(t.parent) && !lines.some((l) => l.includes(t.address + " ")))) lines.push(`${t.address} ${t.name ?? ""} [${t.labels.fleet_role}] ${t.state}/${(t.status as any)?.state ?? t.status ?? "?"} (parent ${t.parent})`);
			return text(lines.join("\n"), { count: ts.length });
		},
	});

	pi.registerTool({
		name: "fleet_wait",
		label: "Fleet Wait",
		description: "DISCOURAGED: blocks your turn until a child reports. Normally end your turn instead; child reports arrive as messages and wake you.",
		parameters: Type.Object({
			mode: Type.Optional(Type.String({ description: "any (default) | all" })),
			timeout: Type.Optional(Type.Number({ description: "seconds, default 180" })),
		}),
		async execute(_id: string, p: any, signal?: AbortSignal) {
			const t = Math.min(Math.max(p.timeout ?? 180, 5), 600);
			const out = await hc(["wait", "--children", p.mode === "all" ? "all" : "any", "--timeout", String(t)], (t + 15) * 1000, signal);
			return text(out.trim() || "(no output)");
		},
	});

	pi.registerTool({
		name: "fleet_read",
		label: "Fleet Read",
		description: "Read a child's screen/history (use after it reported, or when it looks stuck).",
		parameters: Type.Object({ name: Type.String(), lines: Type.Optional(Type.Number({ description: "default 80" })) }),
		async execute(_id: string, p: any, signal?: AbortSignal) {
			const self = await me();
			await assertOwned(self, p.name);
			const out = await hc(["read", "--lines", String(Math.min(p.lines ?? 80, 400)), p.name], 30_000, signal);
			return text(out.slice(-20_000));
		},
	});

	pi.registerTool({
		name: "fleet_send",
		label: "Fleet Send",
		description: "Send a follow-up/steering message to one of your direct children.",
		parameters: Type.Object({ name: Type.String(), message: Type.String() }),
		async execute(_id: string, p: any, signal?: AbortSignal) {
			const self = await me();
			await assertOwned(self, p.name);
			await hc(["send", p.name, p.message], 70_000, signal);
			return text(`Sent to ${p.name}.`);
		},
	});

	pi.registerTool({
		name: "fleet_stop",
		label: "Fleet Stop",
		description: "End a child agent (kill + remove). Closing a worker ends its helpers. Lead: only retire a lead (manager) after its ticket branch is integrated.",
		parameters: Type.Object({ name: Type.String() }),
		async execute(_id: string, p: any, signal?: AbortSignal) {
			const self = await me();
			await assertOwned(self, p.name);
			await hc(["kill", p.name], 30_000, signal).catch(() => {});
			await hc(["rm", p.name], 30_000, signal).catch(() => {});
			return text(`Stopped ${p.name}.`);
		},
	});

	pi.registerTool({
		name: "fleet_report",
		label: "Fleet Report",
		description: "Report a result, blocker or question to your owner (parent terminal). Concise; long output goes to a file and you send the path.",
		parameters: Type.Object({ message: Type.String() }),
		async execute(_id: string, p: any, signal?: AbortSignal) {
			const self = await me();
			if (!self.term.parent) throw new Error("You have no owner terminal to report to.");
			await hc(["send", self.term.parent, p.message], 70_000, signal);
			return text(`Reported to ${self.term.parent}.`);
		},
	});
}
