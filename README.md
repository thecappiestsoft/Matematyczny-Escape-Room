# Matematyczny Escape Room

🌐 **Opis, zrzuty ekranu i wskazówki dla nauczycieli:** [Matematyczny Escape Room na CappySoft.pl](https://cappysoft.pl/2026/11/08/matematyczny-escape-room/)

Edukacyjna gra przygodowa typu point-and-click do nauki matematyki (SP / LO / Technikum).
React + TypeScript + Vite, grafika SVG, zapis w localStorage. © 2026 CappySoft.pl

## Zagraj

https://app.cappysoft.pl/Matematyczny-Escape-Room/

## Uruchomienie

```bash
npm install
npm run dev          # tryb deweloperski (otwiera app.html)
npm run build        # build produkcyjny -> dist/
npm run build:single # cała gra w jednym pliku HTML -> dist-single/app.html
npm run build:pages  # jak build:single + kopia do ./index.html (wersja dla GitHub Pages)
npm test             # automatyczne przejście wszystkich scenariuszy na wszystkich poziomach
```

## GitHub Pages

- `app.html` – punkt wejścia kodu źródłowego (używany przez Vite).
- `index.html` – **gotowa, zbudowana gra** w jednym pliku. To ją wyświetla GitHub Pages
  (Settings → Pages → „Deploy from a branch”, gałąź `main`, folder `/ (root)`).
- Po każdej zmianie kodu workflow `.github/workflows/deploy.yml` uruchamia testy,
  buduje grę i sam odświeża `index.html`. Nie edytuj `index.html` ręcznie.

## Zawartość wersji 1

- 3 kompletne scenariusze (Stara Szkoła, Piramida, Laboratorium) × 4 pomieszczenia × 6–8 obiektów,
  każdy z osobnymi zadaniami dla SP, LO i technikum (inne metody, nie tylko inne liczby).
- 3 zapowiedziane rozdziały kampanii (Bank, Stacja kosmiczna, Zaginione miasto).
- Zamki: klawiatura numeryczna, pokrętła cyfrowe, koła litera+cyfra, koła symboli, zamki na przedmiot,
  mechanizmy z przełącznikami, zamki uruchamiane zdarzeniem (np. światło, zasilanie).
- Zagadki: liczbowe, wybór, porządkowanie, dopasowywanie par, kody łączone z kilku wskazówek, przełączniki,
  wykresy/tabele/figury/zegar/liczby egipskie.
- Ekwipunek, dziennik wskazówek, mapa, 3 poziomy podpowiedzi, czas, punktacja, raport edukacyjny, osiągnięcia.
- Motyw jasny i ciemny (przełącznik ze słońcem i księżycem na ekranie startowym i w menu gry), dwa języki: PL i EN.
- Tryby: szybka gra, kampania, wyzwanie na czas, tryb klasowy (drużyny kolejno na jednym urządzeniu albo wszystkie naraz na telefonach).
- Panel nauczyciela: lekcja, analiza błędów, klucz odpowiedzi, punktacja, eksport CSV/JSON, import, edytor scenariuszy
  z automatycznym sprawdzaniem grywalności, widok prezentacyjny.

## Lekcja z telefonami

1. Tryb klasowy → utwórz lekcję → **Otwórz pokój**. Uczniowie dołączają kodem albo kodem QR i wybierają drużynę.
2. **Start dla wszystkich.** Drużyna gra w jedną wspólną grę na jednym lub kilku urządzeniach: ekwipunek, dziennik, podpowiedzi, punkty i czas są wspólne, ale każda osoba może być w innym pomieszczeniu.
3. Tablica pokazuje na żywo punkty, czas, zagadki i ukończone pomieszczenia. Można zatrzymać zegary wszystkim, zakończyć grę i zacząć następną w tym samym pokoju. Drużyny bez telefonów grają po kolei przy komputerze.

Działają też scenariusze z edytora nauczyciela. Spóźnione osoby dołączają w trakcie, a po odświeżeniu strony gra wraca po obu stronach.

**Ograniczenia:** potrzebny jest internet (bez pokoju gra działa offline), karta z tablicą musi być otwarta. Treść jest szyfrowana i idzie przez publiczne przekaźniki albo bezpośrednio między urządzeniami; przekaźniki widzą adresy IP i godziny. Nie ma kont ani nazwisk, pseudonimy są losowane. Rozwiązania są w kodzie strony, więc wprawna osoba je znajdzie: to gra, a nie sprawdzian. Nie sprawdzono na prawdziwych telefonach, w Safari ani w sieci szkolnej.

```bash
npm run build:single && node scripts/room-test.cjs   # Chrome lub Edge, bez internetu
```

## Architektura

```
src/types.ts              model danych (scenariusz = dane)
src/data/scenarios/       scenariusze (school, pyramid, lab, zapowiedzi)
src/engine/game.ts        silnik: interakcje, zamki, przedmioty, czas, punkty (czyste funkcje)
src/engine/answers.ts     sprawdzanie odpowiedzi
src/engine/report.ts      raport edukacyjny; achievements.ts – osiągnięcia; validate.ts – automatyczny tester
src/storage/repo.ts       interfejs Repository + LocalRepository (łatwa wymiana na backend)
src/engine/actions.ts     ruchy gracza jako dane i sprawdzanie ruchów z sieci
src/net/transport.ts      zapis wyników lekcji
src/net/room.ts           pokój klasy: gra drużyny na kilku telefonach (moduł CappyRoom w src/vendor/)
src/render/               tła, grafiki obiektów, wizualizacje (SVG)
src/ui/                   ekrany, gra, panel nauczyciela, edytor
```

Nowy scenariusz = nowy obiekt `Scenario` (plik w `src/data/scenarios/` lub edytor nauczyciela / import JSON).

## Program na Windows, macOS i Linux

Gotowe wersje, które działają bez internetu i przeglądarki, są w [wydaniach](https://github.com/thecappiestsoft/Matematyczny-Escape-Room/releases/latest). Nie mają płatnego podpisu, więc przy pierwszym uruchomieniu system pokaże ostrzeżenie.

Buduje je GitHub Actions z folderu [`desktop/`](desktop): podnieś wersję w `desktop/package.json`, scal zmianę i dodaj tag z tym samym numerem, np. `v1.0.1`. Paczki trafią do szkicu wydania.

## Dostępność

Stan dostępności (WCAG 2.2 AA) opisuje [DOSTEPNOSC.md](DOSTEPNOSC.md).
