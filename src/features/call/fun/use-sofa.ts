"use client";

import { useCallback, useEffect, useEffectEvent, useState } from "react";
import { useRoomContext } from "@livekit/components-react";
import { RoomEvent, type RemoteParticipant } from "livekit-client";
import { toast } from "sonner";
import { encodeFun, FUN_TOPIC, parseFun } from "@/shared/fun";
import { skyFor, type Sky, type SofaSide } from "@/shared/studio";

type Seat = { seated: boolean; sky: Sky };

const mySky = () => skyFor(new Date().getHours());

/**
 * Sit together: both videos become the two halves of one room, with one sofa across the seam.
 *
 * Each person's own device cuts them out and paints their half behind them, so nothing new is sent or stored: only
 * "on or off", whether the cut-out is showing yet, and whether it's day or night at your place (for your window).
 * Someone whose browser can't do cut-outs (an iPhone) hangs in a frame on the wall above the sofa instead.
 * Either person can start or stop it; it ends when someone leaves the call.
 */
export function useSofa(remote: RemoteParticipant | undefined, seated: boolean) {
  const room = useRoomContext();
  const [on, setOn] = useState(false);
  const [sky, setSky] = useState<Sky>(mySky);
  const [theirs, setTheirs] = useState<Seat>({ seated: false, sky: "day" });
  const active = on && !!remote;

  const tell = useCallback(
    (next: boolean) => {
      const m = { v: 1, t: "sofa", on: next, seated: next && seated, sky } as const;
      void room.localParticipant.publishData(encodeFun(m), { reliable: true, topic: FUN_TOPIC }).catch(() => undefined);
    },
    [room, seated, sky],
  );

  // While it's on, keep the other side up to date (this also answers their invitation).
  useEffect(() => {
    if (active) tell(true);
  }, [active, tell]);

  // Their sky changes during a long call.
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setSky(mySky()), 60_000);
    return () => clearInterval(t);
  }, [active]);

  const toggle = useCallback(() => {
    if (!remote) return void toast.info("Your person has to be in the call to sit together.");
    if (on) tell(false);
    else {
      setSky(mySky());
      setTheirs({ seated: false, sky: "day" });
    }
    setOn(!on);
  }, [on, remote, tell]);

  const onData = useEffectEvent((payload: Uint8Array, from: RemoteParticipant) => {
    const m = parseFun(payload);
    if (m?.t !== "sofa") return;
    const name = from.name || "Your person";
    if (m.on) setTheirs({ seated: m.seated, sky: m.sky });
    if (m.on === on) return;
    if (m.on) setSky(mySky());
    setOn(m.on);
    toast(m.on ? `${name} saved you a seat` : `${name} got up from the sofa`, { id: "sofa" });
  });
  const onLeft = useEffectEvent(() => setOn(false));

  useEffect(() => {
    const data = (payload: Uint8Array, p?: RemoteParticipant, _k?: unknown, topic?: string) => {
      if (topic === FUN_TOPIC && p) onData(payload, p);
    };
    const left = () => onLeft();
    room.on(RoomEvent.DataReceived, data);
    room.on(RoomEvent.ParticipantDisconnected, left);
    return () => {
      room.off(RoomEvent.DataReceived, data);
      room.off(RoomEvent.ParticipantDisconnected, left);
    };
  }, [room]);

  return { on: active, sky, theirs, toggle };
}

/** The same picture on both screens: whoever's id sorts first sits on the left. */
export function sofaSideOf(me: string, them: string | undefined): SofaSide {
  return !them || me < them ? "left" : "right";
}
