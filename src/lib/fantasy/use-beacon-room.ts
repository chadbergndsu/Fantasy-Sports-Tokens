import { useCallback, useEffect, useRef, useState } from "react";
import PartySocket from "partysocket";
import type { League, SportId } from "@/lib/fantasy/types";
import {
  decodeRoomMessage,
  encodeRoomMessage,
  makeRoomId,
  partykitHostFromEnv,
  type RoomPeer,
  type RoomServerMessage,
} from "@/lib/fantasy/room-protocol";

export type RoomStatus = "off" | "connecting" | "live" | "error";

export function useBeaconRoom(opts: {
  sport: SportId;
  displayName: string;
  enabled?: boolean;
  roomId?: string | null;
  onRemoteLeague?: (league: League, rev: number) => void;
}) {
  const host = partykitHostFromEnv();
  const enabled = Boolean(opts.enabled && host && opts.roomId);
  const [status, setStatus] = useState<RoomStatus>(host ? "off" : "off");
  const [peers, setPeers] = useState<RoomPeer[]>([]);
  const [rev, setRev] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<PartySocket | null>(null);
  const revRef = useRef(0);
  const onRemoteRef = useRef(opts.onRemoteLeague);
  onRemoteRef.current = opts.onRemoteLeague;

  useEffect(() => {
    if (!enabled || !host || !opts.roomId) {
      socketRef.current?.close();
      socketRef.current = null;
      setStatus(host ? "off" : "off");
      setPeers([]);
      return;
    }

    setStatus("connecting");
    setError(null);
    const socket = new PartySocket({
      host,
      room: opts.roomId,
    });
    socketRef.current = socket;

    socket.addEventListener("open", () => {
      setStatus("live");
      socket.send(
        encodeRoomMessage({
          type: "hello",
          name: opts.displayName || "Guest",
        }),
      );
      socket.send(encodeRoomMessage({ type: "request-state" }));
    });

    socket.addEventListener("message", (ev) => {
      const msg = decodeRoomMessage(String(ev.data)) as RoomServerMessage | null;
      if (!msg) return;
      switch (msg.type) {
        case "welcome":
          setRev(msg.rev);
          revRef.current = msg.rev;
          setPeers(msg.peers);
          break;
        case "presence":
          setPeers(msg.peers);
          break;
        case "state":
          setRev(msg.rev);
          revRef.current = msg.rev;
          if (msg.league?.sport === opts.sport) {
            onRemoteRef.current?.(msg.league, msg.rev);
          }
          break;
        case "error":
          setError(msg.message);
          break;
        default:
          break;
      }
    });

    socket.addEventListener("close", () => {
      setStatus("off");
    });

    socket.addEventListener("error", () => {
      setStatus("error");
      setError("Room connection failed");
    });

    return () => {
      socket.close();
      socketRef.current = null;
    };
  }, [enabled, host, opts.roomId, opts.displayName, opts.sport]);

  const pushLeague = useCallback((league: League) => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) return false;
    socket.send(
      encodeRoomMessage({
        type: "push-state",
        league,
        rev: revRef.current,
      }),
    );
    return true;
  }, []);

  return {
    host,
    available: Boolean(host),
    status,
    peers,
    rev,
    error,
    pushLeague,
    makeRoomId: (suffix?: string) => makeRoomId(opts.sport, suffix),
  };
}
