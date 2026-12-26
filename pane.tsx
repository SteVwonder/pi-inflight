// The In flight pane, a side entry of a session view: one card per agent's checklist, live; and the small composer
// chip that opens it when the session has checklists.

import type { MessagesOf, SessionId, Translator } from "@earendil-works/pi-roam/v1";
import { CheckIcon, ErrorLine, NotAvailable, useHeld, useMessages } from "@earendil-works/pi-roam/v1/web";
import { type ComposerButtonProps, useSessionSide } from "@earendil-works/pi-roam/v1/web/transcript";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Checklist, ChecklistStatus } from "./contract.ts";
import styles from "./inflight.module.css";
import { messages } from "./messages.ts";
import { Inflight } from "./own.ts";
import { InflightPane } from "./own.web.ts";

/** What the pane and the chip read of the session's live object. */
const READ = ["checklists"] as const;

/** How long without a word makes a working card note it. */
const STALE_MS = 30 * 60_000;

/** The In flight pane for session `session`: all agents' checklists, live. */
export function InflightPaneView({ session }: { readonly session: SessionId }) {
	const { t } = useMessages(messages);
	const hold = useHeld(Inflight, { session }, READ);
	return (
		<div className={styles.pane} data-inflight-pane={session}>
			{hold.kind === "loading" ? (
				<p className={styles.faded}>{t("loading")}</p>
			) : hold.kind === "unavailable" ? (
				<div className={styles.empty} data-inflight-unavailable="">
					<NotAvailable />
					<p className={styles.note}>{hold.why ?? t("noAccess")}</p>
				</div>
			) : hold.kind === "failed" ? (
				<div className={styles.body}>
					<ErrorLine text={hold.error} />
				</div>
			) : (
				<ChecklistBoard checklists={hold.held.data.checklists} />
			)}
		</div>
	);
}

/** The composer's chip: shown while the session has checklists; a press opens the pane. */
export function InflightSummary({ where }: ComposerButtonProps) {
	const { t } = useMessages(messages);
	const side = useSessionSide();
	const session = where.session;
	const hold = useHeld(Inflight, session === undefined ? undefined : { session }, READ);
	const placed = useRef(false);
	const count = hold.kind === "ready" ? hold.held.data.checklists.length : 0;
	// The first time a session with checklists shows (or the first checklist arrives), place the pane beside the chat
	// without moving the focus or the address. Once per mount, so closing it stays closed until the session is opened
	// again.
	useEffect(() => {
		if (placed.current || session === undefined || side === undefined || count === 0) return;
		placed.current = true;
		side.open(InflightPane, undefined, { focus: false });
	}, [session, side, count]);
	if (session === undefined || side === undefined || hold.kind !== "ready") return null;
	const checklists = hold.held.data.checklists;
	if (checklists.length === 0) return null;
	const waiting = checklists.some((checklist) => shownStatus(checklist) === "waiting");
	return (
		<button
			className={styles.chip}
			data-inflight-chip={waiting ? "waiting" : "active"}
			onClick={() => side.open(InflightPane)}
			type="button"
		>
			{waiting ? t("chipWaiting") : t("chip", checklists.length)}
		</button>
	);
}

/** The cards in the pane's order: needs you first, then working, then done, newest first within each. */
function ChecklistBoard({ checklists }: { readonly checklists: readonly Checklist[] }) {
	const { t } = useMessages(messages);
	const sorted = useMemo(() => [...checklists].sort(order), [checklists]);
	const now = useNow();
	if (sorted.length === 0) {
		return (
			<div className={styles.empty} data-inflight-empty="">
				<p className={styles.emptyTitle}>{t("emptyTitle")}</p>
				<p className={styles.note}>{t("emptyHint")}</p>
			</div>
		);
	}
	return (
		<div className={styles.list}>
			{sorted.map((checklist) => (
				<ChecklistCard checklist={checklist} key={checklist.conversation} now={now} />
			))}
		</div>
	);
}

/** One agent's checklist as a card. */
function ChecklistCard({ checklist, now }: { readonly checklist: Checklist; readonly now: number }) {
	const { t } = useMessages(messages);
	const done = checklist.steps.filter((step) => step.state === "done").length;
	const total = checklist.steps.length;
	const percent = total === 0 ? 0 : Math.round((done / total) * 100);
	const status = shownStatus(checklist);
	const statusWordText = statusWord(status, t);
	const minutes = Math.max(0, Math.floor((now - checklist.updatedAt) / 60_000));
	const updated =
		minutes < 1
			? t("updatedNow")
			: minutes < 60
				? t("updatedMinutes", minutes)
				: minutes < 24 * 60
					? t("updatedHours", Math.floor(minutes / 60))
					: t("updatedDays", Math.floor(minutes / (24 * 60)));
	const stale = status === "working" && now - checklist.updatedAt > STALE_MS;
	return (
		<article className={styles.card} data-inflight-card={checklist.conversation} data-inflight-status={status}>
			<header className={styles.cardHead}>
				<h3 className={styles.cardTitle}>{checklist.title}</h3>
				<span className={styles.status} data-inflight-status={status}>
					{statusWordText}
				</span>
			</header>
			{checklist.summary === "" ? null : <p className={styles.summary}>{checklist.summary}</p>}
			{total === 0 ? null : (
				<>
					<div
						aria-valuemax={total}
						aria-valuemin={0}
						aria-valuenow={done}
						className={styles.progress}
						role="progressbar"
					>
						<div className={styles.progressFill} style={{ width: `${percent}%` }} />
					</div>
					<ul className={styles.steps}>
						{checklist.steps.map((step, index) => (
							<li className={styles.step} data-inflight-step={step.state} key={`${index}:${step.text}`}>
								<span aria-hidden="true" className={styles.mark} data-state={step.state}>
									{step.state === "done" ? <CheckIcon /> : null}
								</span>
								<span className={styles.stepText}>{step.text}</span>
							</li>
						))}
					</ul>
				</>
			)}
			<footer className={styles.foot}>
				<span>{agentWord(checklist.agent, t)}</span>
				<span aria-hidden="true">·</span>
				<span>{updated}</span>
				{stale ? (
					<>
						<span aria-hidden="true">·</span>
						<span className={styles.stale} data-inflight-stale="">
							{t("noWord")}
						</span>
					</>
				) : null}
			</footer>
		</article>
	);
}

/** The order of statuses on the page. */
const STATUS_ORDER: Readonly<Record<ChecklistStatus, number>> = { waiting: 0, working: 1, done: 2 };

/** The page's order: needs you first, then working, then done; newest updated first within each. */
function order(a: Checklist, b: Checklist): number {
	const byStatus = STATUS_ORDER[shownStatus(a)] - STATUS_ORDER[shownStatus(b)];
	if (byStatus !== 0) return byStatus;
	if (a.updatedAt !== b.updatedAt) return b.updatedAt - a.updatedAt;
	return a.conversation.localeCompare(b.conversation);
}

type Translate = Translator<(typeof messages)["namespace"], MessagesOf<typeof messages>>;

/** A checklist's status as the page shows it: a waiting step also means it needs the person. */
function shownStatus(checklist: Checklist): ChecklistStatus {
	if (checklist.status === "done") return "done";
	if (checklist.status === "waiting" || checklist.steps.some((step) => step.state === "waiting")) return "waiting";
	return checklist.status;
}

/** The visible word for a checklist's status. */
function statusWord(status: ChecklistStatus, t: Translate): string {
	switch (status) {
		case "working":
			return t("statusWorking");
		case "waiting":
			return t("statusWaiting");
		case "done":
			return t("statusDone");
	}
}

/** The visible name of the agent that owns the checklist. */
function agentWord(agent: string, t: Translate): string {
	if (agent === "main") return t("mainAgent");
	if (agent === "agent") return t("agentUnknown");
	return agent;
}

/** A minute clock for the cards' updated lines, ticking only while the pane is shown. */
function useNow(): number {
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		const timer = setInterval(() => setNow(Date.now()), 60_000);
		return () => clearInterval(timer);
	}, []);
	return now;
}
