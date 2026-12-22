import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../app/context';
import { LEVEL_NAMES } from '../../data/topics';
import { buildReport } from '../../engine/report';
import { tx } from '../../i18n';
import { act, guestGame, guestScenario, leaveRoom, type Shared } from '../../net/room';
import type { Level } from '../../types';
import type { KrGuest } from '../../vendor/kapi-room.js';
import { ConfirmButton, RoomThumb } from '../common';
import { GameScreen } from '../game/GameScreen';
import { LangSwitch } from '../LangSwitch';
import { ResultsScreen } from '../screens/Results';

/** Telefon lub tablet drużyny */
export function GuestApp({ guest }: { guest: KrGuest }) {
  const app = useApp();
  const shared = guest.state as Shared | null;
  const sc = guestScenario(guest);
  const game = guestGame();
  const team = guest.teams.find((t) => t.id === guest.me?.team);
  const [picking, setPicking] = useState(false);
  const ended = guest.status === 'ended' || guest.status === 'kicked' || guest.status === 'left' || guest.status === 'replaced';

  /* po ucieczce najpierw animacja, potem raport */
  const [shown, setShown] = useState<string | null>(game && game.status !== 'playing' ? game.id : null);
  const over = game && game.status !== 'playing' ? game.id : null;
  useEffect(() => {
    if (!over || shown === over) return;
    const id = setTimeout(() => setShown(over), game?.status === 'won' && !app.settings.reducedMotion ? 2600 : 300);
    return () => clearTimeout(id);
  }, [over, shown, game?.status, app.settings.reducedMotion]);
  const report = useMemo(() => (over && sc && game ? buildReport(game, sc) : null), [over, sc]); // eslint-disable-line react-hooks/exhaustive-deps

  if (report && shown === over && !ended) return <ResultsScreen report={report} achievements={[]} scenarioId={report.scenarioId} onLeave={leaveRoom} />;
  if (game && sc && shared && !ended) {
    const mates = team?.n ?? 1;
    return (
      <>
        {guest.status !== 'connected' && <p className="guest-offline" role="status">{tx('Szukam połączenia. Ruchy zostaną wysłane później.', 'Reconnecting. Your moves will be sent later.')}</p>}
        <GameScreen key={game.id} initial={game} scenario={sc} team={{ state: game, paused: shared.paused, mates, act, onLeave: leaveRoom }} />
      </>
    );
  }

  let body;
  if (ended) {
    const why = guest.status === 'kicked' ? tx('Osoba prowadząca usunęła to urządzenie z pokoju.', 'The teacher removed this device from the room.')
      : guest.status === 'replaced' ? tx('Gra jest otwarta w innej karcie.', 'The game is open in another tab.') : tx('Pokój jest zamknięty.', 'The room is closed.');
    body = <><h1>{why}</h1><button className="btn btn--primary btn--big" onClick={leaveRoom}>{tx('Przejdź do gry', 'Go to the game')}</button></>;
  } else if (!team || picking) {
    body = (
      <>
        <h1>{tx('Wybierz swoją drużynę', 'Choose your team')}</h1>
        <p className="muted">{tx('Cała drużyna gra w jedną grę: wspólny ekwipunek, dziennik i punkty.', 'The whole team plays one game: shared inventory, journal and points.')}</p>
        <div className="guest-teams">
          {guest.teams.map((t) => <button key={t.id} className="btn btn--big" aria-pressed={t.id === team?.id} onClick={() => { void guest.chooseTeam(t.id).catch(() => undefined); setPicking(false); }}><strong>{t.name}</strong><span>👥 {t.n ?? 0}</span></button>)}
        </div>
      </>
    );
  } else {
    body = (
      <>
        <p className="muted">{tx('Twoja drużyna', 'Your team')}</p>
        <h1>{team.name}</h1>
        <p>{tx('Czekacie na start. Zacznie go osoba prowadząca.', 'Waiting for the start. The teacher will begin.')}</p>
        {sc && <div className="guest-scenario"><RoomThumb scenario={sc} /><div><strong>{sc.title}</strong><span className="muted">{LEVEL_NAMES[shared!.level as Level]} • {shared!.timeLimit ? `${shared!.timeLimit} min` : tx('bez limitu czasu', 'no time limit')}</span></div></div>}
        <ul className="guest-tips">
          <li>{tx('Rozdzielcie się: każda osoba może być w innym pomieszczeniu.', 'Split up: everyone can be in a different room.')}</li>
          <li>{tx('Mówcie sobie, co widzicie. Wskazówki z jednego miejsca otwierają zamki w innym.', 'Tell each other what you see. Clues from one place open locks in another.')}</li>
          <li>{tx('Ustalcie odpowiedź razem. Błąd kosztuje punkty i na chwilę blokuje zamek całej drużynie.', 'Agree on the answer together. A mistake costs points and locks the mechanism for the whole team for a moment.')}</li>
        </ul>
        <button className="btn" onClick={() => setPicking(true)}>{tx('Zmień drużynę', 'Change team')}</button>
      </>
    );
  }
  return (
    <div className="screen guest">
      <header className="guest-head"><span>{guest.me?.nick}</span><LangSwitch lang={app.settings.lang} onChange={app.switchLang} /></header>
      <section className="panel">{body}</section>
      {!ended && <ConfirmButton className="btn btn--small" label={tx('Wyjdź z pokoju', 'Leave the room')} confirmLabel={tx('Na pewno? Kliknij ponownie', 'Sure? Click again')} onConfirm={leaveRoom} />}
    </div>
  );
}
