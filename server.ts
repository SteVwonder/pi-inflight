// The In flight plugin on the server: the checklists' store, the live session object people's pages hold and the
// session's worker writes, and cleanup when a session is removed for good.

import {
	type Admission,
	type Admit,
	allow,
	constant,
	defineFacet,
	deny,
	forbidden,
	type PiRoamPrincipal,
} from "@earendil-works/pi-roam/v1";
import { callerKey, SessionAccess } from "@earendil-works/pi-roam/v1/server";
import { SessionRemoved } from "@earendil-works/pi-roam/v1/server/sessions";
import { Inflight } from "./own.ts";
import { InflightStore, serveStore } from "./store.ts";

/** At most this many checklists are sent to a page; one per live agent, far fewer in practice. */
const MAX_CHECKLISTS = 200;

const ALLOWED: Admission<Record<string, never>> = allow({});
const DENIED: Admission<never> = deny("node.inflight: not let in on this session");

/** People let in on the session's agent thing, the session's own worker, and the server. */
const admit: Admit<typeof Inflight, PiRoamPrincipal> = ({ session }, principal, self) => {
	switch (principal.kind) {
		case "server":
			return constant(ALLOWED);
		case "worker":
			return constant(principal.session === session ? ALLOWED : DENIED);
		case "person": {
			const { answer } = self.get(SessionAccess, { session, callerKey: callerKey(principal) });
			return self.derive([answer], ([now]) => (now === null ? DENIED : ALLOWED));
		}
	}
};

/** Refuses a person's write: only the session's own worker writes checklists. */
function refusePerson(ctx: { readonly principal?: PiRoamPrincipal }): void {
	if (ctx.principal?.kind === "person") throw forbidden("node.inflight: only an agent writes a checklist");
}

export default defineFacet((host, self) => {
	serveStore(host);
	host.serve(
		Inflight,
		({ session }, _principal, _admitted, self) => {
			const store = self.get(InflightStore, {});
			const rows = self.liveQuery(store.checklists.ofSession, { session }, { first: MAX_CHECKLISTS });
			return {
				checklists: self.derive([rows], ([{ rows: found }]) => found),
				set: async (draft, ctx) => {
					refusePerson(ctx);
					return store.set({ session, draft }, ctx);
				},
				clear: async ({ conversation }, ctx) => {
					refusePerson(ctx);
					await store.clear({ session, conversation }, ctx);
					return { ok: true as const };
				},
			};
		},
		{ admit },
	);
	self.contribute(SessionRemoved, async (session, ctx) => {
		const store = await ctx.get(InflightStore, {});
		try {
			await store.forget({ session }, ctx);
		} finally {
			store.release();
		}
	});
});
