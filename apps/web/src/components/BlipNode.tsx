import type { ReactNode } from "react";
import type { BlipView, TyperView } from "../wave/types";
import { AgentCard } from "./AgentCards";
import { BlipCard, type BlipActions } from "./BlipCard";
import { TypingBubble } from "./TypingBubble";
import { AgentThinking, type PendingAgent } from "./AgentStatus";
import { authorTone, isOwnBlip } from "./ui";

/** Decision replay: shows the thread read-only and marks cited / current blips. */
export interface ReplayDecor {
  /** DOM id prefix, so replay blips never reuse the live thread's `b-<id>` ids. */
  idPrefix: string;
  className: (blipId: string) => string;
  badge: (blipId: string) => ReactNode;
}

/** Recursive thread item: one blip card (or agent card), then its replies and reply-typers. */
export function BlipNode(props: {
  blip: BlipView;
  /** Replies grouped by parent id. */
  childrenOf: Map<string, BlipView[]>;
  byId: Map<string, BlipView>;
  typers: TyperView[];
  editors: Map<string, string>;
  myName: string;
  highlightId: string | null;
  decidedIds: Set<string | undefined>;
  /** Agent calls in flight, shown under the blip they reply to. */
  pending: PendingAgent[];
  actions: BlipActions;
  /** Decision replay: render read-only and mark blips. */
  replay?: ReplayDecor;
}) {
  const { blip, childrenOf, byId, typers, editors, myName, highlightId, decidedIds, pending, actions, replay } = props;
  const children = childrenOf.get(blip.id) ?? [];
  const childTypers = typers.filter((t) => t.target === blip.id);
  const childPending = pending.filter((p) => p.parentId === blip.id);

  // A deleted blip with nothing under it disappears entirely.
  if (blip.deleted && children.length === 0 && childTypers.length === 0 && childPending.length === 0) return null;

  const lockedBy = editors.get(blip.id);
  const own = isOwnBlip(blip, myName);

  const classes = [
    "rw-blip",
    blip.kind === "agent" ? "rw-blip--agent" : "rw-blip--human",
    own ? "rw-blip--own" : "",
    blip.kind === "human" ? `rw-blip--tone-${authorTone(byId, blip.author)}` : "",
    lockedBy ? "rw-blip--locked" : "",
    blip.pinned ? "rc-is-pinned" : "",
    blip.card ? "rc-has-card" : "",
    highlightId === blip.id ? "rc-highlight" : "",
    replay?.className(blip.id) ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <li className={classes} id={`${replay?.idPrefix ?? "b-"}${blip.id}`}>
      {replay?.badge(blip.id)}
      {blip.card && !blip.deleted ? (
        <AgentCard
          blip={blip}
          myName={myName}
          decided={decidedIds.has(blip.id)}
          onAddDecisions={(texts) => actions.onAddDecisions(blip.id, texts, `${blip.card?.agent ?? "agent"} summary`)}
          onTogglePin={() => actions.onTogglePin(blip.id)}
          onDismiss={() => actions.onDelete(blip.id)}
          onJump={actions.onJump}
        />
      ) : (
        <BlipCard
          blip={blip}
          parent={blip.parentId ? byId.get(blip.parentId) : undefined}
          myName={myName}
          lockedBy={lockedBy}
          decided={decidedIds.has(blip.id)}
          actions={actions}
          readOnly={Boolean(replay)}
        />
      )}

      {(children.length > 0 || childTypers.length > 0 || childPending.length > 0) && (
        <ul className="rw-children">
          {children.map((c) => (
            <BlipNode key={c.id} {...props} blip={c} />
          ))}
          {childPending.map((p) => (
            <AgentThinking key={p.key} agent={p.agent} status={p.status} />
          ))}
          {childTypers.map((t) => (
            <TypingBubble key={`typing-${blip.id}-${t.name}`} name={t.name} />
          ))}
        </ul>
      )}
    </li>
  );
}
