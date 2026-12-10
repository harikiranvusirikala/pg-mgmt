"use client";

import { BedDoubleIcon, DoorOpenIcon, LayersIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { EmptyState, Money, PageHeader } from "@/components/ui/blocks";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { FormMessage, type FormState } from "@/components/ui/form-message";
import { Input, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useActionForm } from "@/components/ui/use-action-form";
import { toRupeesInput } from "@/domain/money";
import { nextFloor, nextRoomNo, roomRange } from "@/domain/rooms";
import type { BedsSummary } from "@/domain/stays";
import { cn } from "@/lib/utils";
import { addRoomsAction, removeRoomAction, updateRoomAction } from "./actions";

export interface RoomCard {
  id: string;
  roomNo: string;
  floor: string;
  capacity: number;
  defaultRent?: number;
  comments?: string;
  occupants: string[];
}

const ALL = "all";

/** Which "Add rooms" dialog is open: a new floor, or more rooms on an existing one. */
type Adding = { kind: "floor" } | { kind: "rooms"; floor: string } | null;

export function RoomsBoard({ pgId, rooms, beds }: { pgId: string; rooms: RoomCard[]; beds: BedsSummary }) {
  const [floor, setFloor] = useState(ALL);
  const [adding, setAdding] = useState<Adding>(null);
  const [editing, setEditing] = useState<RoomCard | null>(null);
  const floors = useMemo(() => [...new Set(rooms.map((r) => r.floor))], [rooms]);
  // A floor that no longer exists (its last room removed) falls back to all floors.
  const chosen = floor !== ALL && floors.includes(floor) ? floor : ALL;
  const shown = floors.filter((f) => chosen === ALL || f === chosen);
  const roomsOn = (f: string) => rooms.filter((r) => r.floor === f);
  const freeOn = (f: string) => roomsOn(f).reduce((n, r) => n + Math.max(r.capacity - r.occupants.length, 0), 0);

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Rooms"
        description={
          rooms.length
            ? `${floors.length} floor${floors.length === 1 ? "" : "s"} · ${rooms.length} room${rooms.length === 1 ? "" : "s"} · ${beds.filled} of ${beds.capacity} beds filled · ${beds.vacant} vacant`
            : "Add your rooms floor by floor to start checking tenants in."
        }
        actions={
          <Button onClick={() => setAdding({ kind: "floor" })}>
            <PlusIcon /> Add a floor
          </Button>
        }
      />

      {rooms.length === 0 ? (
        <EmptyState
          icon={DoorOpenIcon}
          title="No rooms yet"
          description="Start with a floor: its rooms and how many beds each has. Add the other floors the same way."
          action={<Button onClick={() => setAdding({ kind: "floor" })}>Add your first floor</Button>}
        />
      ) : (
        <>
          {floors.length > 1 && (
            // One tap to a floor; each shows how many beds are free there.
            <div role="group" aria-label="Show floor" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {[ALL, ...floors].map((f) => {
                const active = chosen === f;
                const free = f === ALL ? beds.vacant : freeOn(f);
                return (
                  <Button key={f} variant={active ? "default" : "outline"} size="sm" aria-pressed={active} onClick={() => setFloor(f)} className="shrink-0 rounded-full">
                    {f === ALL ? "All floors" : `Floor ${f}`}
                    <span className={cn("rounded-full px-1.5 text-xs tabular-nums", active ? "bg-primary-foreground/20" : "bg-muted text-muted-foreground")}>{free} free</span>
                  </Button>
                );
              })}
            </div>
          )}
          {shown.map((f) => {
            const onFloor = roomsOn(f);
            const capacity = onFloor.reduce((n, r) => n + r.capacity, 0);
            const free = freeOn(f);
            return (
              <section key={f} aria-labelledby={`floor-${f}`} className="grid gap-4 rounded-2xl border bg-brand-wash p-3 shadow-xs sm:p-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-brand text-primary-foreground" aria-hidden>
                    <LayersIcon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 id={`floor-${f}`} className="text-lg font-semibold">
                      Floor {f}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {onFloor.length} room{onFloor.length === 1 ? "" : "s"} · {capacity - free} of {capacity} beds filled · {free} free
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setAdding({ kind: "rooms", floor: f })} aria-label={`Add rooms to floor ${f}`}>
                    <PlusIcon /> Add rooms
                  </Button>
                </div>
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {onFloor.map((room) => (
                    <li key={room.id}>
                      <RoomTile room={room} onOpen={() => setEditing(room)} />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </>
      )}

      {adding && (
        <AddRoomsDialog
          key={adding.kind === "rooms" ? `rooms-${adding.floor}` : "floor"}
          pgId={pgId}
          floor={adding.kind === "rooms" ? adding.floor : null}
          suggestedFloor={nextFloor(floors)}
          roomNosOn={(f) => roomsOn(f).map((r) => r.roomNo)}
          onClose={() => setAdding(null)}
          onAdded={(f) => setFloor((current) => (current === ALL ? ALL : f))}
        />
      )}
      {editing && <EditRoomDialog key={editing.id} pgId={pgId} room={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

/** A room, shaded by how full it is (as in the old app), with its occupants. */
function RoomTile({ room, onOpen }: { room: RoomCard; onOpen: () => void }) {
  const filled = room.occupants.length;
  const full = filled >= room.capacity;
  const share = Math.min(filled / room.capacity, 1);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="relative flex h-full w-full flex-col gap-2 overflow-hidden rounded-xl border bg-card p-4 text-left shadow-xs outline-none transition-colors hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
      style={{ backgroundImage: `linear-gradient(135deg, color-mix(in oklch, var(--brand-from) ${Math.round(share * 22)}%, transparent), color-mix(in oklch, var(--brand-to) ${Math.round(share * 18)}%, transparent))` }}
    >
      <div className="flex items-start justify-between gap-2">
        {/* The visible text names the button (WCAG 2.5.3), with words for screen readers: "Room 501, 1 free, 3/4 beds filled". */}
        <span className="text-xl font-semibold tabular-nums">
          <span className="sr-only">Room </span>
          {room.roomNo}
          <span className="sr-only">,</span>
        </span>
        <Badge variant={full ? "secondary" : filled === 0 ? "outline" : "muted"}>{full ? "Full" : `${room.capacity - filled} free`}</Badge>
      </div>
      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <BedDoubleIcon className="size-4" aria-hidden />
        <span className="tabular-nums">
          <span className="sr-only">, </span>
          {filled}/{room.capacity}
          <span className="sr-only"> beds filled</span>
        </span>
        {room.defaultRent !== undefined && (
          <>
            <span aria-hidden>·</span>
            <Money paise={room.defaultRent} />
          </>
        )}
      </div>
      <div className="flex gap-1" aria-hidden>
        {Array.from({ length: room.capacity }, (_, i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < filled ? "bg-brand" : "bg-muted")} />
        ))}
      </div>
      {room.occupants.length > 0 && <p className="line-clamp-2 text-xs text-muted-foreground">{room.occupants.join(", ")}</p>}
      {room.comments && <p className="line-clamp-2 text-xs italic text-muted-foreground">{room.comments}</p>}
    </button>
  );
}

/**
 * Adds rooms by floor: "Add a floor" (the floor suggested, editable) or a floor's own "Add rooms"
 * (the floor fixed). The range helper starts at the next room number on that floor.
 */
function AddRoomsDialog({
  pgId,
  floor: fixedFloor,
  suggestedFloor,
  roomNosOn,
  onClose,
  onAdded,
}: {
  pgId: string;
  floor: string | null;
  suggestedFloor: string;
  roomNosOn: (floor: string) => string[];
  onClose: () => void;
  onAdded: (floor: string) => void;
}) {
  const [floor, setFloor] = useState(fixedFloor ?? suggestedFloor);
  const [roomNos, setRoomNos] = useState("");
  const [from, setFrom] = useState(nextRoomNo(floor, roomNosOn(floor)));
  const [to, setTo] = useState("");
  const range = roomRange(from, to);
  const title = fixedFloor ? `Add rooms to floor ${fixedFloor}` : "Add a floor";
  const { state, pending, formProps } = useActionForm(async (previous: FormState, formData: FormData) => {
    const result = await addRoomsAction(pgId, previous, formData);
    if (result.message) {
      toast.success(result.message);
      onAdded(String(formData.get("floor") ?? ""));
      onClose();
    }
    return result;
  });

  function changeFloor(value: string) {
    // Keep the range's start in step with the floor until the person types their own.
    if (from === nextRoomNo(floor, roomNosOn(floor))) setFrom(nextRoomNo(value.trim(), roomNosOn(value.trim())));
    setFloor(value);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form {...formProps} className="grid gap-5" aria-label={title}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              {fixedFloor ? "More rooms on this floor, each with the same number of beds." : "The floor's rooms, each with the same number of beds. Add more rooms to it later from its panel."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-5 sm:grid-cols-2">
            {fixedFloor ? (
              <input type="hidden" name="floor" value={fixedFloor} />
            ) : (
              <Field label="Floor" htmlFor="floor" hint="A number, or a name such as G">
                <Input id="floor" name="floor" required maxLength={20} value={floor} onChange={(e) => changeFloor(e.target.value)} />
              </Field>
            )}
            <Field label="Beds in each room" htmlFor="capacity">
              <Input id="capacity" name="capacity" type="number" inputMode="numeric" min={1} max={30} required defaultValue={2} />
            </Field>
          </div>
          <Field label="Room numbers" htmlFor="roomNos" hint="Separate them with commas. Letters, digits and hyphens.">
            <Textarea id="roomNos" name="roomNos" required value={roomNos} onChange={(e) => setRoomNos(e.target.value)} placeholder={from ? `${from}, ${Number(from) + 1}, ${Number(from) + 2}` : "G-1, G-2"} rows={2} />
          </Field>
          <fieldset className="grid gap-2 rounded-lg border border-dashed p-3">
            <legend className="px-1 text-xs text-muted-foreground">Or fill in a range</legend>
            <div className="flex items-end gap-2">
              <Field label="From" htmlFor="range-from" className="flex-1">
                <Input id="range-from" inputMode="numeric" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="501" />
              </Field>
              <Field label="To" htmlFor="range-to" className="flex-1">
                <Input id="range-to" inputMode="numeric" value={to} onChange={(e) => setTo(e.target.value)} placeholder={from && /^\d+$/.test(from) ? String(Number(from) + 11) : "512"} />
              </Field>
              <Button type="button" variant="secondary" disabled={!range} onClick={() => range && setRoomNos((current) => (current.trim() ? `${current.trim().replace(/,$/, "")}, ${range}` : range))}>
                Fill in
              </Button>
            </div>
          </fieldset>
          <Field label="Rent per bed (optional)" htmlFor="defaultRent" hint="Used as each new tenant's rent; you can change it per tenant">
            <Input id="defaultRent" name="defaultRent" inputMode="decimal" placeholder="6500" />
          </Field>
          <FormMessage state={{ error: state.error }} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <SubmitButton pending={pending} pendingText="Adding…">
              Add rooms
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditRoomDialog({ pgId, room, onClose }: { pgId: string; room: RoomCard; onClose: () => void }) {
  const [removing, startRemove] = useTransition();
  const { state, pending, formProps } = useActionForm(async (previous: FormState, formData: FormData) => {
    const result = await updateRoomAction(pgId, room.id, previous, formData);
    if (result.message) {
      toast.success(result.message);
      onClose();
    }
    return result;
  });
  const filled = room.occupants.length;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form {...formProps} className="grid gap-5" aria-label={`Room ${room.roomNo}`}>
          <DialogHeader>
            <DialogTitle>Room {room.roomNo}</DialogTitle>
            <DialogDescription>
              Floor {room.floor} · {filled ? `${room.occupants.join(", ")}` : "Nobody staying"}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Beds" htmlFor="edit-capacity" hint={filled ? `At least ${filled}: that many are staying` : undefined}>
              <Input id="edit-capacity" name="capacity" type="number" inputMode="numeric" min={Math.max(filled, 1)} max={30} required defaultValue={room.capacity} />
            </Field>
            <Field label="Rent per bed" htmlFor="edit-rent">
              <Input id="edit-rent" name="defaultRent" inputMode="decimal" defaultValue={room.defaultRent !== undefined ? toRupeesInput(room.defaultRent) : ""} placeholder="6500" />
            </Field>
          </div>
          <Field label="Comments" htmlFor="edit-comments">
            <Textarea id="edit-comments" name="comments" defaultValue={room.comments} maxLength={300} placeholder="Attached bathroom, balcony…" />
          </Field>
          <FormMessage state={{ error: state.error }} />
          <DialogFooter className="sm:justify-between">
            <Button
              type="button"
              variant="destructive-outline"
              disabled={removing || filled > 0}
              title={filled > 0 ? "Move the tenants out first" : undefined}
              onClick={() =>
                startRemove(async () => {
                  const result = await removeRoomAction(pgId, room.id);
                  if (result.error) toast.error(result.error);
                  else {
                    toast.success(result.message ?? "Room removed.");
                    onClose();
                  }
                })
              }
            >
              <Trash2Icon /> Remove room
            </Button>
            <SubmitButton pending={pending} pendingText="Saving…">
              Save
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
