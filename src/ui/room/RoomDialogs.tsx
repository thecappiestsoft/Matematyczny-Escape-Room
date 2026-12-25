import { useEffect, useRef } from 'react';
import { getLang, tx } from '../../i18n';
import { clearError, joined, CappyRoom, roomOptions, showDialog, useRoom } from '../../net/room';
import type { KrHost } from '../../vendor/kapi-room.js';
import { Modal } from '../common';

/** Miejsce na gotowy ekran CappyRoom (kod, dołączanie, lista osób) */
function KrBox({ mount, dep }: { mount: (el: HTMLElement) => { destroy(): void }; dep?: unknown }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const w = mount(ref.current!);
    return () => w.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dep]);
  return <div ref={ref} className="kr-box" />;
}

export const RoomCode = ({ host }: { host: KrHost }) => <KrBox dep={host} mount={(el) => CappyRoom.ui.host(el, host, { lang: getLang() })} />;
export const RoomPeople = ({ host }: { host: KrHost }) => <KrBox dep={host} mount={(el) => CappyRoom.ui.people(el, host, { lang: getLang() })} />;

/** Okna pokoju: kod w trakcie gry, dołączanie, błędy połączenia */
export function RoomDialogs() {
  const { host, guest, dialog, error } = useRoom();
  if (error) {
    return (
      <Modal title={tx('Nie udało się połączyć', 'Could not connect')} onClose={clearError}>
        <p>{error}</p>
        <p className="muted">{tx('Gra bez pokoju działa jak zwykle.', 'The game works as usual without a room.')}</p>
        <button className="btn btn--primary" onClick={clearError}>OK</button>
      </Modal>
    );
  }
  if (dialog === 'code' && host) return <Modal title={tx('Dołączanie do pokoju', 'Joining the room')} onClose={() => showDialog(null)} wide><RoomCode host={host} /></Modal>;
  if (dialog === 'join' && !guest) {
    return <Modal title={tx('Mam kod pokoju', 'I have a room code')} onClose={() => showDialog(null)}><KrBox mount={(el) => CappyRoom.ui.join(el, roomOptions(), { lang: getLang(), onJoin: joined })} /></Modal>;
  }
  return null;
}
