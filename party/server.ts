/**
 * Beacon League live draft room — PartyKit server.
 * Deploy: npx partykit deploy
 * Dev:    npx partykit dev
 */
import type * as Party from "partykit/server";
import type { League } from "../src/lib/fantasy/types";

type Peer = { id: string; name: string };

type ClientMsg =
  | { type: "hello"; name: string }
  | { type: "push-state"; league: League; rev?: number }
  | { type: "request-state" };

type ServerMsg =
  | { type: "welcome"; roomId: string; rev: number; peers: Peer[] }
  | { type: "presence"; peers: Peer[] }
  | { type: "state"; league: League; rev: number; from?: string }
  | { type: "error"; message: string };

export default class DraftRoom implements Party.Server {
  league: League | null = null;
  rev = 0;
  names = new Map<string, string>();

  constructor(readonly room: Party.Room) {}

  onConnect(conn: Party.Connection) {
    this.names.set(conn.id, "Guest");
    this.send(conn, {
      type: "welcome",
      roomId: this.room.id,
      rev: this.rev,
      peers: this.peerList(),
    });
    if (this.league) {
      this.send(conn, {
        type: "state",
        league: this.league,
        rev: this.rev,
      });
    }
    this.broadcastPresence();
  }

  onClose(conn: Party.Connection) {
    this.names.delete(conn.id);
    this.broadcastPresence();
  }

  onMessage(message: string, sender: Party.Connection) {
    let msg: ClientMsg;
    try {
      msg = JSON.parse(message) as ClientMsg;
    } catch {
      this.send(sender, { type: "error", message: "Bad JSON" });
      return;
    }

    switch (msg.type) {
      case "hello": {
        const name = (msg.name || "Guest").trim().slice(0, 40) || "Guest";
        this.names.set(sender.id, name);
        this.broadcastPresence();
        break;
      }
      case "request-state": {
        if (this.league) {
          this.send(sender, {
            type: "state",
            league: this.league,
            rev: this.rev,
          });
        }
        break;
      }
      case "push-state": {
        if (!msg.league || typeof msg.league !== "object") {
          this.send(sender, { type: "error", message: "Missing league" });
          return;
        }
        if (!Array.isArray(msg.league.teams) || !Array.isArray(msg.league.matchups)) {
          this.send(sender, { type: "error", message: "Invalid league shape" });
          return;
        }
        // Accept if newer or equal unknown rev (fellowship LWW with bump)
        const incoming = typeof msg.rev === "number" ? msg.rev : this.rev;
        if (incoming < this.rev) {
          // Stale — send canonical back to sender
          if (this.league) {
            this.send(sender, {
              type: "state",
              league: this.league,
              rev: this.rev,
            });
          }
          return;
        }
        this.league = msg.league;
        this.rev = Math.max(this.rev + 1, incoming + 1);
        const out: ServerMsg = {
          type: "state",
          league: this.league,
          rev: this.rev,
          from: sender.id,
        };
        this.room.broadcast(JSON.stringify(out));
        break;
      }
      default: {
        this.send(sender, { type: "error", message: "Unknown message" });
      }
    }
  }

  private peerList(): Peer[] {
    return [...this.names.entries()].map(([id, name]) => ({ id, name }));
  }

  private broadcastPresence() {
    const msg: ServerMsg = { type: "presence", peers: this.peerList() };
    this.room.broadcast(JSON.stringify(msg));
  }

  private send(conn: Party.Connection, msg: ServerMsg) {
    conn.send(JSON.stringify(msg));
  }
}

DraftRoom satisfies Party.Worker;
