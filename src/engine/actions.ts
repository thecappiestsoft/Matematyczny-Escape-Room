/* =========================================================================
 * Ruchy gracza jako dane. Ten sam ruch wykonuje przeglądarka gracza (od razu)
 * i komputer prowadzącego (to jego wynik obowiązuje), gdy drużyna gra
 * na kilku urządzeniach naraz.
 * ========================================================================= */
import type { GameObject, Scenario } from '../types';
import type { AnswerValue } from './answers';
import { enterRoom, escape, examine, isUnlocked, submitAnswer, takeHint, useItem, visibleObjects, type GameState, type Outcome } from './game';

export type Action =
  | { do: 'look'; obj: string }
  | { do: 'answer'; obj: string; value: AnswerValue }
  | { do: 'use'; obj: string; item: string }
  | { do: 'hint'; puzzle: string }
  | { do: 'go'; room: string }
  | { do: 'exit' };

export function runAction(s: GameState, sc: Scenario, a: Action): Outcome {
  switch (a.do) {
    case 'look': return examine(s, sc, a.obj);
    case 'answer': return submitAnswer(s, sc, a.obj, a.value);
    case 'use': return useItem(s, sc, a.obj, a.item);
    case 'hint': return takeHint(s, sc, a.puzzle);
    case 'go': return enterRoom(s, sc, a.room);
    case 'exit': return escape(s);
  }
}

/** Obiekty, do których drużyna może teraz podejść (we wszystkich odwiedzonych pomieszczeniach) */
function reachable(s: GameState, sc: Scenario): GameObject[] {
  return sc.rooms.filter((r) => s.visitedRooms.includes(r.id)).flatMap((r) => visibleObjects(s, sc, r));
}

/** Czy ruch z sieci jest możliwy: przerobiona strona ucznia nie przejdzie przez zamknięte drzwi */
export function isAllowed(s: GameState, sc: Scenario, a: Action): boolean {
  if (s.status !== 'playing') return false;
  const objs = reachable(s, sc);
  const openDoor = (test: (d: NonNullable<GameObject['door']>) => boolean) => objs.some((o) => !!o.door && isUnlocked(s, o) && test(o.door));
  switch (a.do) {
    case 'look': case 'use': return objs.some((o) => o.id === a.obj);
    case 'answer': return (typeof a.value === 'string' || Array.isArray(a.value) || typeof a.value === 'number') && objs.some((o) => o.id === a.obj);
    case 'hint': return objs.some((o) => o.lock?.type === 'puzzle' && o.lock.puzzle === a.puzzle);
    case 'go': return s.visitedRooms.includes(a.room) || openDoor((d) => 'to' in d && d.to === a.room);
    case 'exit': return openDoor((d) => 'exit' in d);
    default: return false;
  }
}
