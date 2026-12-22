/* =========================================================================
 * Wyniki lekcji w trybie klasowym.
 *
 * Drużyny grają kolejno na jednym urządzeniu albo wszystkie naraz na własnych
 * telefonach (net/room.ts). W obu przypadkach wynik trafia tutaj, a tablica
 * nauczyciela dowiaduje się o nim przez `subscribe`.
 * ========================================================================= */
import type { GameReport } from '../engine/report';
import { repo, type ClassSession } from '../storage/repo';

export interface ClassTransport {
  createSession(s: ClassSession): Promise<void>;
  /** Zapis wyniku końcowego drużyny */
  submitResult(sessionId: string, team: string, r: GameReport): Promise<void>;
  /** Subskrypcja zmian (tablica wyników nauczyciela) */
  subscribe(sessionId: string, cb: (s: ClassSession) => void): () => void;
}

/** Oznaczenie lekcji w nazwie pliku CSV. Kod do dołączania podaje pokój (net/room.ts). */
export function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

/** Dane w localStorage komputera nauczyciela */
export class LocalClassTransport implements ClassTransport {
  private listeners = new Map<string, Set<(s: ClassSession) => void>>();

  async createSession(s: ClassSession) { repo.saveClassSession(s); }
  async submitResult(sessionId: string, team: string, r: GameReport) {
    const s = repo.getClassSessions().find((x) => x.id === sessionId);
    if (!s) return;
    const t = s.teams.find((x) => x.name === team);
    if (t) t.result = r;
    if (s.teams.every((x) => x.result)) s.status = 'finished';
    repo.saveClassSession(s);
    this.listeners.get(sessionId)?.forEach((cb) => cb(s));
  }
  subscribe(sessionId: string, cb: (s: ClassSession) => void) {
    if (!this.listeners.has(sessionId)) this.listeners.set(sessionId, new Set());
    this.listeners.get(sessionId)!.add(cb);
    return () => this.listeners.get(sessionId)?.delete(cb);
  }
}

export const classTransport: ClassTransport = new LocalClassTransport();
