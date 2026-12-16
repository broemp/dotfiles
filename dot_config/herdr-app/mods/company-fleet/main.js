// Fleet panel: Manager -> Lead (one ticket, one worktree) -> short-lived workers -> helpers.
// Reads the fleet_* labels that ~/.pi/agent/extensions/fleet.ts puts on hc terminals. Click a row to peek.
import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { terminals, run, theme, props, closeOverlay, home } from "herdr";

const ROLE = { manager: "MGR", lead: "LEAD", implementer: "IMPL", generalist: "GEN", reviewer: "REV", scout: "SCOUT" };

const short = (cwd) => {
  if (!cwd) return "";
  const h = home();
  const p = cwd.startsWith(h + "/") ? "~" + cwd.slice(h.length) : cwd;
  return p.replace(/^~\/\.herdr\/worktrees\//, "wt/");
};

function buildTree(all) {
  const fleet = all.filter((x) => x.labels?.fleet_role && x.state !== "finished");
  const byParent = new Map();
  for (const x of fleet) {
    const k = x.parent ?? "";
    if (!byParent.has(k)) byParent.set(k, []);
    byParent.get(k).push(x);
  }
  const addrs = new Set(fleet.map((x) => x.address));
  const rows = [];
  const walk = (parent, depth) => {
    for (const x of byParent.get(parent) ?? []) {
      rows.push({ x, depth });
      walk(x.address, depth + 1);
    }
  };
  // Roots: managers (any terminal that owns fleet agents) and orphans whose parent is not a fleet agent.
  const rootParents = [...byParent.keys()].filter((k) => !addrs.has(k));
  for (const rp of rootParents) {
    const mgr = all.find((x) => x.address === rp);
    rows.push({ x: mgr ?? { address: rp || "?", name: "manager", labels: { fleet_role: "manager" }, status: "idle", cwd: "" }, depth: 0, manager: true });
    walk(rp, 1);
  }
  return rows;
}

export default class Fleet extends View {
  close() {
    closeOverlay(props().overlay);
  }
  render() {
    const t = theme();
    const rows = buildTree(terminals());
    const leads = rows.filter((r) => r.x.labels?.fleet_role === "lead").length;
    const workers = rows.filter((r) => !r.manager && !["lead"].includes(r.x.labels?.fleet_role)).length;
    const dot = (s) => t[s] ?? t.dim;

    const row = (r, i) => {
      const x = r.x;
      const role = r.manager ? "manager" : x.labels.fleet_role;
      const status = typeof x.status === "string" ? x.status : x.status?.state ?? "idle";
      const isLead = role === "lead";
      return h_flex()
        .id(`fl-${i}`)
        .h(isLead ? 34 : 28)
        .flex_none()
        .pl(14 + r.depth * 22)
        .pr(12)
        .gap(9)
        .items_center()
        .cursor_pointer()
        .hover((s) => s.bg(t.hover))
        .when(isLead, (el) => el.mt(6).bg(t.surface ?? t.hover))
        .on_click(() => run("terminal.peek", { terminal: x.address }))
        .child(div().flex_none().w(9).h(9).rounded_full().bg(dot(status)))
        .child(div().flex_none().w(46).text_size(10).font_semibold().text_color(isLead ? t.accent : t.dim).child(ROLE[role] ?? role))
        .child(div().flex_1().min_w(0).truncate().text_color(t.foreground).when(isLead, (d) => d.font_semibold()).child(x.labels?.fleet_ticket && isLead ? `${x.labels.fleet_ticket}  ${x.name ?? ""}` : (x.name ?? x.address)))
        .child(div().flex_none().max_w(260).truncate().text_size(11).text_color(t.dim).child(short(x.cwd)))
        .child(div().flex_none().w(52).text_size(11).text_color(dot(status)).child(status));
    };

    return v_flex()
      .id("fleet")
      .w_full()
      .h_full()
      .min_h(0)
      .bg(t.popover)
      .text_size(13)
      .on_key_down((e, cx) => {
        if (e.key === "escape") {
          this.close();
          cx.stop_propagation();
        }
      })
      .child(
        h_flex().h(44).flex_none().px(14).items_center().gap(10)
          .child(div().flex_1().text_size(15).font_semibold().text_color(t.foreground).child("Fleet"))
          .child(div().text_size(11).text_color(t.dim).child(`${leads} lead${leads === 1 ? "" : "s"} · ${workers} worker${workers === 1 ? "" : "s"}`))
          .child(div().id("fleet-esc").px(6).py(2).rounded(5).text_size(11).text_color(t.dim).cursor_pointer().hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click(() => this.close()).child("Esc")),
      )
      .child(
        v_flex().flex_1().min_h(0).overflow_hidden().pb(10)
          .when(rows.length === 0, (el) => el.child(div().p(20).text_color(t.dim).child("No fleet agents running. Start a lead with fleet_spawn.")))
          .children(rows.map(row)),
      );
  }
}
