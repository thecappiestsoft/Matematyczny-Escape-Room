# Dostępność: Matematyczny-Escape-Room

Cel: WCAG 2.2, poziom AA. Wzorzec: cappy-a11y v1.
Ostatni przegląd: 2026-12-27 (axe-core w Chrome, skrypt przechodzący ekran startowy klawiszem Tab, szerokość 320 px czyli powiększenie 400%).

Czytnik ekranu (NVDA) i test ręczny: jeszcze nie wykonane.

Błędy WCAG w axe przed i po poprawkach: 57 → 42. Liczone łącznie na 76 ekranach, po polsku i angielsku, przy 1280 i 320 px. Test automatyczny wykrywa tylko część problemów.

## Spełnione

- [x] Jest link „Przejdź do treści” (2.4.1), główny obszar strony, nagłówek główny (1.3.1)
- [x] Język strony zmienia się razem z PL/EN (3.1.1)
- [x] Klawisz Tab na ekranie startowym przechodzi przez 20 elementów i wraca na początek. Każdy ma nazwę (2.1.1, 2.1.2, 4.1.2)
- [x] Przedmioty w pokojach mają w nazwie także swoje napisy (1.1.1, 2.5.3)
- [x] Szerokie tabele przewija się klawiaturą
- [x] Menu i tabele mieszczą się na wąskim telefonie
- [x] Klawiatura na dalszych ekranach: skrypt przeszedł klawiszem Tab 19 ekranów. Nigdzie się nie zaciął, a każdy element ma nazwę (2.1.1, 2.1.2, 4.1.2)
- [x] Okna: Esc zamyka wszystkie sprawdzone okna (5) (2.1.2)

## Do zrobienia

- [ ] Test z NVDA i ręczny test klawiaturą.

## Znane ograniczenia

- Test axe wciąż zgłasza różnicę spacji między napisem na rysunku a nazwą przedmiotu. To fałszywy alarm: słowa są te same.

## Zgłaszanie problemów

Problemy z dostępnością: zakładka Issues w tym repozytorium albo kontakt przez cappysoft.pl.
