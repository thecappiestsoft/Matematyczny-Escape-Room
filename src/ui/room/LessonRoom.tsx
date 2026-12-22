import { tx } from '../../i18n';
import { bindLesson, endLesson, liveOf, membersOf, openRoom, setPaused, showDialog, startLesson, teamId, useRoom } from '../../net/room';
import type { ClassSession } from '../../storage/repo';
import type { Scenario } from '../../types';
import { ConfirmButton } from '../common';
import { RoomCode, RoomPeople } from './RoomDialogs';

/** Tablica lekcji: drużyny na własnych telefonach */
export function LessonRoom({ session, scenario }: { session: ClassSession; scenario: Scenario }) {
  const { host, busy } = useRoom();
  const live = liveOf(session.id);

  if (!host || !live) {
    return (
      <section className="panel lesson-room">
        <h2>📱 {tx('Wszystkie drużyny naraz, na własnych telefonach', 'All teams at once, on their own phones')}</h2>
        <p className="muted">{tx('Drużyna gra wspólnie na jednym albo kilku urządzeniach. Osoby mogą być w różnych pomieszczeniach, a ekwipunek, dziennik i punkty mają wspólne. Potrzebny jest internet. Bez kont i nazwisk.', 'A team plays together on one or more devices. People can be in different rooms but share the inventory, journal and points. Internet is required. No accounts or names.')}</p>
        {host
          ? <ConfirmButton className="btn btn--primary" label={tx('Przenieś pokój do tej lekcji', 'Move the room to this lesson')} confirmLabel={tx('Poprzednia gra na telefonach zniknie. Kliknij', 'The previous game on phones will be lost. Click')} onConfirm={() => bindLesson(session, scenario)} />
          : <button className="btn btn--primary" disabled={busy} onClick={() => void openRoom(session, scenario)}>{busy ? tx('Otwieram…', 'Opening…') : tx('Otwórz pokój', 'Open a room')}</button>}
      </section>
    );
  }

  const people = host.people.filter((p) => p.online && !p.pilot);
  const free = people.filter((p) => !p.team).length;
  const ready = session.teams.filter((_, i) => membersOf(teamId(i)).length).length;
  const games = Object.values(live.games);
  const playing = games.some((g) => g.status === 'playing');

  return (
    <section className="panel lesson-room">
      {live.phase === 'lobby' ? (
        <>
          <h2>📱 {tx('Dołączcie i wybierzcie drużynę', 'Join and choose your team')}</h2>
          <RoomCode host={host} />
          <div className="btn-row">
            <button className="btn btn--primary btn--big" disabled={!ready} onClick={startLesson}>▶ {tx('Start dla wszystkich', 'Start for everyone')}</button>
            <span className="muted">{tx('Drużyny z osobami', 'Teams with people')}: {ready}/{session.teams.length}{free > 0 && ` • ${tx('bez drużyny', 'without a team')}: ${free}`}</span>
          </div>
        </>
      ) : (
        <div className="btn-row">
          <button className="room-code" onClick={() => showDialog('code')} title={tx('Pokaż kod i QR', 'Show the code and QR')}>📱 <strong>{host.displayCode}</strong> • 👥 {people.length}</button>
          {playing && <button className="btn" onClick={() => setPaused(!live.paused)}>{live.paused ? `▶ ${tx('Wznów', 'Resume')}` : `⏸ ${tx('Pauza', 'Pause')}`}</button>}
          {playing && <ConfirmButton className="btn btn--danger" label={tx('Zakończ wszystkim', 'End for everyone')} confirmLabel={tx('Na pewno zakończyć? Kliknij ponownie', 'Really end? Click again')} onConfirm={endLesson} />}
          {!playing && <button className="btn btn--primary" onClick={() => bindLesson(session, scenario)}>{tx('Nowa gra w tym pokoju', 'New game in this room')}</button>}
          {live.paused && <strong className="lesson-paused">{tx('Pauza: czas stoi na wszystkich telefonach', 'Paused: the clock is stopped on every phone')}</strong>}
        </div>
      )}
      <details className="lesson-people">
        <summary>{tx('Osoby i drużyny (nie pokazuj na rzutniku)', 'People and teams (do not show on the projector)')}</summary>
        <RoomPeople host={host} />
      </details>
    </section>
  );
}
