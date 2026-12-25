/** Typy tylko tych części modułu CappyRoom, których używa ta gra. */
export interface KrPerson { id: string; nick: string; team: string | null; pilot: boolean; online: boolean }
export interface KrTeam { id: string; name: string; color: string; /** osoby w drużynie (na telefonie) */ n?: number }
export interface KrMessage { from: string; person: KrPerson; type: string; data: unknown; reply(v?: unknown): void; reject(text: string): void }
interface KrBase {
  status: string;
  on(events: 'message', fn: (m: KrMessage) => void): () => void;
  on(events: string, fn: () => void): () => void;
}
export interface KrHost extends KrBase {
  displayCode: string; joinUrl: string; people: KrPerson[]; state: unknown; hostData: unknown;
  setState(v: unknown): void; setData(id: string, v: unknown): void; setHostData(v: unknown): void;
  setTeams(t: KrTeam[], mode: 'auto' | 'choose' | 'host'): void; setTeam(id: string, team: string | null): void; end(): void;
}
export interface KrGuest extends KrBase {
  me: KrPerson | null; state: unknown; data: unknown; teams: KrTeam[];
  chooseTeam(id: string): Promise<void>; send(type: string, data: unknown): Promise<unknown>; leave(): void;
}
interface KrWidget { destroy(): void }
export interface KapiRoomApi {
  version: string;
  support(): string;
  errorText(e: unknown, lang: string): string;
  parseJoin(s: string): unknown;
  create(o: object): Promise<KrHost>;
  resumeHost(o: object): Promise<KrHost | null>;
  resumeJoin(o: object): Promise<KrGuest | null>;
  ui: {
    host(el: Element, r: KrHost, o: object): KrWidget;
    join(el: Element, cfg: object, o: { lang: string; onJoin: (r: KrGuest) => void }): KrWidget;
    people(el: Element, r: KrHost, o: object): KrWidget;
  };
}
