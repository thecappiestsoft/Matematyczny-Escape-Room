/* =========================================================================
 * Pokój klasy (CappyRoom): drużyny grają na własnych telefonach lub tabletach.
 *
 * Każda drużyna ma JEDNĄ grę. Prowadzi ją komputer nauczyciela (silnik to czyste
 * funkcje), a telefony wysyłają ruchy. Telefon wykonuje swój ruch od razu,
 * a potem przyjmuje stan od prowadzącego, więc nikt nie czeka na sieć.
 * Własne na telefonie jest tylko miejsce: osoby z drużyny mogą być w różnych pomieszczeniach.
 *
 * Bez pokoju gra niczego nie wysyła i działa jak dotąd.
 * ========================================================================= */
import { useSyncExternalStore } from 'react';
import { isAllowed, runAction, type Action } from '../engine/actions';
import { giveUp, newGame, tick, type GameState, type Outcome } from '../engine/game';
import { buildReport } from '../engine/report';
import { getLang } from '../i18n';
import { repo, type ClassSession } from '../storage/repo';
import type { Scenario } from '../types';
import '../vendor/kapi-room.js';
import type { KapiRoomApi, KrGuest, KrHost, KrMessage } from '../vendor/kapi-room.js';
import { classTransport } from './transport';

export const CappyRoom = (globalThis as unknown as { CappyRoom: KapiRoomApi }).CappyRoom;

/** To widzą wszystkie telefony */
export interface Shared {
  phase: 'lobby' | 'run'; paused: boolean; scenarioId: string; level: string; timeLimit: number | null;
  /** scenariusz z edytora nauczyciela; wbudowane telefon ma u siebie */
  custom?: Scenario;
}
/** To dostaje osoba z drużyny */
interface TeamData { game: GameState | null; ack: number }
/** Prywatne dane prowadzącego, wracają po odświeżeniu strony */
interface Live { session: ClassSession; phase: Shared['phase']; paused: boolean; custom?: Scenario; games: Record<string, GameState>; acks: Record<string, number> }

interface View { host: KrHost | null; guest: KrGuest | null; dialog: 'code' | 'join' | null; busy: boolean; error: string }
let view: View = { host: null, guest: null, dialog: null, busy: false, error: '' };
const listeners = new Set<() => void>();
/** Nowy obiekt przy każdej zmianie (także wewnątrz pokoju), żeby React odświeżył widok */
const set = (p: Partial<View> = {}) => { view = { ...view, ...p }; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useRoom = (): View => useSyncExternalStore(subscribe, () => view);

export function roomOptions(): object {
  const q = new URLSearchParams(location.search);
  const o: Record<string, unknown> = { app: 'matematycznyescaperoom', lang: getLang(), nicks: 'generated' };
  if (!/^https?:$/.test(location.protocol)) o.joinUrl = 'https://app.cappysoft.pl/Matematyczny-Escape-Room/';
  const port = q.get('broker') ?? '';
  if (/^\d+$/.test(port)) { o.brokers = [`ws://127.0.0.1:${port}`]; o.rtc = false; } // testy: scripts/room-test.cjs
  if (q.has('local')) o.local = true; // karty jednej przeglądarki, bez internetu
  return o;
}

const fail = (e: unknown) => set({ busy: false, error: CappyRoom.errorText(e, getLang()) });
export const clearError = () => set({ error: '' });
export function showDialog(dialog: View['dialog']) {
  const problem = dialog && CappyRoom.support();
  if (problem) fail(problem); else set({ dialog });
}

/* ------------------------------ prowadzący ------------------------------ */

const COLORS = ['#c0392b', '#1f6fb2', '#2e8b57', '#b8860b', '#7d3c98', '#c2571a', '#117a8b', '#a03468'];
let live: Live | null = null;
let scenario: Scenario | null = null;
let findScenario: (id: string) => Scenario | undefined = () => undefined;
/** ostatnio wysłana drużyna danej osoby */
const sentTeam = new Map<string, string | null>();

export const teamId = (i: number) => `t${i + 1}`;
export const liveOf = (sessionId: string): Live | null => (view.host && live?.session.id === sessionId ? live : null);
export const liveSessionId = () => (view.host && live ? live.session.id : null);
export const membersOf = (id: string) => view.host?.people.filter((p) => p.team === id && !p.pilot) ?? [];

const save = () => view.host?.setHostData(live);
function shareState() {
  if (!live) return;
  const s = live.session;
  view.host?.setState({ phase: live.phase, paused: live.paused, scenarioId: s.scenarioId, level: s.level, timeLimit: s.timeLimit, ...(live.custom ? { custom: live.custom } : {}) } satisfies Shared);
}
function sendPerson(id: string, team: string | null) {
  if (!live) return;
  sentTeam.set(id, team);
  view.host?.setData(id, { game: (team && live.games[team]) || null, ack: live.acks[id] ?? 0 } satisfies TeamData);
}
const dirty = new Set<string>();
/** Kilka ruchów naraz to jedna wysyłka: publiczne przekaźniki nie lubią drobnicy */
function sendTeam(id: string) {
  if (!dirty.size) setTimeout(() => { const L = [...dirty]; dirty.clear(); L.forEach((t) => membersOf(t).forEach((p) => sendPerson(p.id, t))); }, 150);
  dirty.add(id);
}

function finish(id: string) {
  if (!live || !scenario) return;
  const report = buildReport(live.games[id], scenario);
  repo.addResult(report);
  void classTransport.submitResult(live.session.id, live.session.teams[Number(id.slice(1)) - 1].name, report);
}

/** Drużyna, w której ktoś jest, dostaje grę; dotyczy też spóźnionych */
function ensureGames() {
  if (!live || !scenario || live.phase !== 'run') return;
  const s = live.session;
  s.teams.forEach((t, i) => {
    const id = teamId(i);
    if (live!.games[id] || !membersOf(id).length) return;
    live!.games[id] = newGame({
      scenarioId: s.scenarioId, level: s.level, mode: 'class', timeLimit: s.timeLimit, timeoutBehavior: s.timeoutBehavior,
      hintLimit: s.hintLimit, includeBonus: s.includeBonus, playerName: t.name, teamName: t.name, classSessionId: s.id,
    }, scenario!, repo.getSettings().scoring);
    sendTeam(id);
  });
}

function onPeople() {
  ensureGames();
  for (const p of view.host?.people ?? []) if (sentTeam.get(p.id) !== p.team) sendPerson(p.id, p.team);
  save();
  set();
}

function onMessage(m: KrMessage) {
  if (m.type !== 'act') return;
  m.reply(1);
  const d = m.data as { id?: unknown; a?: unknown } | null;
  const team = m.person.team;
  if (!live || !scenario || typeof d?.id !== 'number' || !d.a || d.id <= (live.acks[m.from] ?? 0)) return;
  live.acks[m.from] = d.id;
  const game = team ? live.games[team] : undefined;
  let changed = false;
  if (team && game && live.phase === 'run' && !live.paused) {
    try {
      if (isAllowed(game, scenario, d.a as Action)) {
        const next = runAction(game, scenario, d.a as Action).state;
        changed = next !== game;
        live.games[team] = next;
        if (next.status !== 'playing') finish(team);
      }
    } catch { /* uszkodzony ruch: zostaje poprzedni stan */ }
  }
  if (changed && team) sendTeam(team); else sendPerson(m.from, team);
  save();
  set();
}

let last = Date.now();
setInterval(() => {
  const now = Date.now(), dt = Math.floor((now - last) / 1000);
  if (!live || !view.host || live.phase !== 'run' || live.paused) { last = now; return; }
  if (dt < 1) return;
  last += dt * 1000;
  let any = false;
  for (const [id, g] of Object.entries(live.games)) {
    if (g.status !== 'playing') continue;
    any = true;
    const next = (live.games[id] = tick(g, dt).state);
    if (next.timedOut !== g.timedOut) sendTeam(id);
    if (next.status !== 'playing') finish(id);
  }
  if (any) { save(); set(); }
}, 500);

function attachHost(h: KrHost) {
  sentTeam.clear();
  h.on('people', onPeople);
  h.on('message', onMessage);
  h.on('status', () => set());
  h.on('end', () => { live = null; set({ host: null, dialog: null }); });
  set({ host: h, busy: false });
}

/** Pokój gra tę lekcję; wcześniejsza rozgrywka na telefonach znika (wyniki lekcji zostają) */
export function bindLesson(session: ClassSession, sc: Scenario) {
  const h = view.host;
  if (!h) return;
  live = { session: structuredClone(session), phase: 'lobby', paused: false, games: {}, acks: live?.acks ?? {}, ...(sc.custom ? { custom: sc } : {}) };
  live.session.teams.forEach((t) => { delete t.result; });
  scenario = sc;
  shareState();
  h.setTeams(session.teams.map((t, i) => ({ id: teamId(i), name: t.name, color: COLORS[i % COLORS.length] })), 'choose');
  for (const p of h.people) sendPerson(p.id, p.team);
  save();
  set();
}

export async function openRoom(session: ClassSession, sc: Scenario) {
  if (view.busy || view.host) return;
  const problem = CappyRoom.support();
  if (problem) return fail(problem);
  set({ busy: true });
  try { attachHost(await CappyRoom.create(roomOptions())); bindLesson(session, sc); } catch (e) { fail(e); }
}

export function startLesson() { if (live) { live.phase = 'run'; live.paused = false; shareState(); onPeople(); } }
export function setPaused(on: boolean) {
  if (!live) return;
  live.paused = on;
  shareState();
  Object.keys(live.games).forEach(sendTeam); // wyrównuje zegary
  save(); set();
}
export function endLesson() {
  if (!live) return;
  for (const [id, g] of Object.entries(live.games)) if (g.status === 'playing') { live.games[id] = giveUp(g); finish(id); sendTeam(id); }
  save(); set();
}

/* ------------------------------ telefon ucznia ------------------------------ */

/** Gra drużyny widziana z telefonu: stan prowadzącego + własne ruchy, których jeszcze nie potwierdził */
let base: TeamData = { game: null, ack: 0 };
let baseTeam: string | null = null;
let myRoom: string | null = null;
let pending: { id: number; a: Action }[] = [];
let outbox: typeof pending = [];
let nextId = 1;
let sending = false;
let mine: GameState | null = null;
let clock = 0;

export const guestScenario = (g: KrGuest): Scenario | undefined => {
  const s = g.state as Shared | null;
  return s?.custom ?? (s ? findScenario(s.scenarioId) : undefined);
};
export const guestGame = () => mine;

function rebuild() {
  const sc = view.guest && guestScenario(view.guest);
  if (!base.game || !sc) { mine = null; return; }
  let g = base.game;
  if (!myRoom || !g.visitedRooms.includes(myRoom)) myRoom = pending.some((p) => p.a.do === 'go') ? myRoom : g.visitedRooms[g.visitedRooms.length - 1];
  g = { ...g, elapsed: g.elapsed + clock };
  for (const p of pending) { try { g = runAction(g, sc, p.a).state; } catch { /* ruch już nieaktualny */ } }
  mine = { ...g, roomId: myRoom ?? g.roomId };
}

function onData() {
  const g = view.guest;
  if (!g) return;
  const d = (g.data as TeamData | null) ?? { game: null, ack: 0 };
  const team = g.me?.team ?? null;
  if (team !== baseTeam || d.game?.id !== base.game?.id) { baseTeam = team; myRoom = null; pending = []; outbox = []; }
  if (d !== base) clock = 0;
  base = d;
  nextId = Math.max(nextId, d.ack + 1);
  pending = pending.filter((p) => p.id > d.ack);
  rebuild();
  set();
}

/** Wysyła ruchy po kolei; ruch znika z `pending`, gdy przyjdzie stan, który go uwzględnia */
async function pump() {
  if (sending) return;
  sending = true;
  while (outbox.length && view.guest) {
    try { await view.guest.send('act', outbox.shift()); } catch { outbox = []; pending = []; rebuild(); set(); }
  }
  sending = false;
}

/** Ruch na telefonie: skutek od razu, potem potwierdzenie prowadzącego */
export function act(a: Action): Outcome {
  const sc = view.guest && guestScenario(view.guest);
  if (!mine || !sc) throw new Error('Brak gry');
  if ((view.guest!.state as Shared).paused || mine.status !== 'playing') return { state: mine, events: [] };
  const out = runAction(mine, sc, a);
  if (a.do === 'go') myRoom = a.room;
  // ponowne obejrzenie tego samego obiektu niczego nie zmienia, więc nie zajmuje sieci
  if (a.do === 'look' && JSON.stringify(out.state) === JSON.stringify(mine)) return { state: mine, events: out.events };
  const move = { id: nextId++, a };
  pending.push(move);
  outbox.push(move);
  mine = { ...out.state, roomId: myRoom ?? out.state.roomId };
  void pump();
  return { state: mine, events: out.events };
}

function attachGuest(g: KrGuest) {
  g.on('data me state status end', onData);
  set({ guest: g, dialog: null });
  setInterval(() => {
    const s = g.state as Shared | null;
    if (s?.phase !== 'run' || s.paused || base.game?.status !== 'playing' || g.status !== 'connected') return;
    clock++;
    rebuild();
    set();
  }, 1000);
  onData();
}
export const joined = attachGuest;

export function leaveRoom() {
  try { view.guest?.leave(); } catch { /* pokój już zamknięty */ }
  history.replaceState(null, '', location.pathname + location.search);
  location.reload();
}

/* ------------------------------ start strony ------------------------------ */

/** Po odświeżeniu wraca pokój prowadzącego albo miejsce ucznia; link z kodem otwiera dołączanie.
 *  Zwraca lekcję, którą prowadzi ten komputer. */
export async function bootRoom(find: (id: string) => Scenario | undefined): Promise<string | null> {
  findScenario = find;
  if (CappyRoom.support()) return null;
  try {
    const h = await CappyRoom.resumeHost(roomOptions());
    if (h) {
      const saved = h.hostData as Live | null;
      const sc = saved && (saved.custom ?? find(saved.session.scenarioId));
      if (!saved || !sc) { h.end(); return null; }
      live = saved;
      scenario = sc;
      attachHost(h);
      onPeople();
      return saved.session.id;
    }
    const g = await CappyRoom.resumeJoin(roomOptions());
    if (g) { attachGuest(g); return null; }
  } catch (e) { fail(e); }
  if (CappyRoom.parseJoin(location.hash)) showDialog('join');
  return null;
}
/** Po zmianie języka lub dodaniu scenariusza telefon i komputer szukają na nowej liście */
export function setFinder(find: typeof findScenario) {
  findScenario = find;
  if (live && !live.custom) scenario = find(live.session.scenarioId) ?? scenario;
  if (view.guest) rebuild();
}
