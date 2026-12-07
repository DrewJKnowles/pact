import { ActionForm, Field, SubmitButton } from "@/components/form";
import { PersonFace } from "@/components/person-face";
import { Textarea } from "@/components/ui/textarea";
import { REACTION_KINDS } from "@/lib/constants";
import { formatDelta, formatMoney } from "@/lib/logic/money";
import { weekDelta } from "@/lib/logic/progress";
import { saveComment, toggleReaction } from "@/server/actions";
import { cn } from "@/lib/utils";

type Comment = { id: string; authorName: string; body: string };
type Reaction = { userId: string; kind: string };

export function CheckInCard({
  name,
  avatarMediaId,
  rating,
  incomeCents,
  previousIncome,
  actions,
  wins,
  blockers,
  commitments,
  mine,
  checkInId,
  comments,
  reactions,
  viewerId,
}: {
  name: string;
  avatarMediaId: string | null;
  rating: number;
  incomeCents: number;
  previousIncome: number | null;
  actions: string;
  wins: string;
  blockers: string;
  commitments: string;
  mine: boolean;
  checkInId: string;
  comments: Comment[];
  reactions: Reaction[];
  viewerId: string;
}) {
  const delta = weekDelta(incomeCents, previousIncome);
  return (
    <article className="grid gap-6 border border-border p-5 md:p-7">
      <header className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <PersonFace name={name} mediaId={avatarMediaId} />
          <div>
            <h3 className="font-serif text-2xl tracking-tight">{name}</h3>
            <p className="text-sm text-muted-foreground">{formatMoney(incomeCents)}</p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">{rating} / 10</p>
      </header>
      {delta != null ? (
        <p className="text-sm text-muted-foreground">{formatDelta(delta)} versus the week before</p>
      ) : null}
      <Block label="Actions" text={actions} />
      {wins ? <Block label="Wins" text={wins} /> : null}
      {blockers ? <Block label="Blocked" text={blockers} /> : null}
      <Block label="Next week" text={commitments} />
      {!mine ? (
        <div className="flex flex-wrap gap-2">
          {REACTION_KINDS.map((kind) => {
            const on = reactions.some((reaction) => reaction.userId === viewerId && reaction.kind === kind.id);
            return (
              <form key={kind.id} action={toggleReaction}>
                <input type="hidden" name="checkInId" value={checkInId} />
                <input type="hidden" name="kind" value={kind.id} />
                <button
                  type="submit"
                  aria-pressed={on}
                  className={cn(
                    "h-9 rounded-full border px-3 text-xs tracking-wide transition-colors",
                    on ? "border-bronze text-foreground" : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {kind.label}
                </button>
              </form>
            );
          })}
        </div>
      ) : null}
      {comments.length > 0 ? (
        <ul className="grid gap-3 border-t border-border pt-4">
          {comments.map((comment) => (
            <li key={comment.id} className="text-sm leading-relaxed">
              <span className="text-muted-foreground">{comment.authorName}. </span>
              {comment.body}
            </li>
          ))}
        </ul>
      ) : null}
      {!mine ? (
        <ActionForm action={saveComment} className="grid gap-3">
          <input type="hidden" name="checkInId" value={checkInId} />
          <Field label="Hold them to it">
            <Textarea name="body" required placeholder="A short note on their week." />
          </Field>
          <SubmitButton variant="outline" className="w-fit" pendingLabel="Sending…">
            Leave a note
          </SubmitButton>
        </ActionForm>
      ) : null}
    </article>
  );
}

function Block({ label, text }: { label: string; text: string }) {
  return (
    <div className="grid gap-2">
      <p className="text-[11px] tracking-[0.18em] text-muted-foreground uppercase">{label}</p>
      <p className="text-sm leading-relaxed whitespace-pre-wrap">{text}</p>
    </div>
  );
}
