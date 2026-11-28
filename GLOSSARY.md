# Glossary

Terms are the Swedish words used in the app.

**Funktionsområde**: An area of the organization that groups Projekt. Contains many Projekt. It is Inte påbörjat when all its Projekt are, Avslutat when all are, and Pågående otherwise; Borttagna Projekt do not count.

**Projekt**: A piece of work the organization tracks. Belongs to at most one Funktionsområde (and can be moved to another, or out of any). Has exactly one Hill chart.
_Avoid_: Project

**Genomgång**: A walk through every Funktionsområde and Projekt one at a time, as in a weekly review. Funktionsområden come in name order (Swedish, with numbers by value: "Fas 2" before "Fas 10"), each followed by its Projekt in name order, with Utan funktionsområde and its Projekt last. A Projekt or Funktionsområde that became Avslutat more than 7 days ago is left out; one that became Avslutat within the last 7 days stays in, after the others in its Funktionsområde. Borttagna are always left out. It has a first and a last step and does not wrap around.
_Avoid_: Bläddring, Rundtur, Visning

**Utan funktionsområde**: Where the Projekt that belong to no Funktionsområde are listed. Not a Funktionsområde: it has no dates, no Funktionsansvarig, no status, is never Över tid and cannot be taken away.

**Inte påbörjat Projekt**: A Projekt whose Scopes are all at Läge 0, or that has none yet.
_Avoid_: Ej startat, Planerat, Not started

**Pågående Projekt**: A Projekt with at least one Scope above Läge 0 that is not Avslutat.
_Avoid_: Aktiv, Öppen

**Avslutat Projekt**: A Projekt whose Scopes are all at Läge 100. A Projekt with no Scopes is never Avslutat, and nobody can mark one Avslutat: it follows Läge alone, so it stops being Avslutat as soon as a Scope moves back from Läge 100 or a Scope is added.
_Avoid_: Klart, Stängt

**Notion-status**: The status a Projekt or Funktionsområde has in Notion, shown exactly as it is there. It decides nothing in Apogee and is separate from whether it is Inte påbörjat, Pågående or Avslutat; the two may disagree.
_Avoid_: Status (on its own)

**Hill chart**: The visual of one Projekt: a hill on which each of its Scopes is placed. The left half is Utforskar, the right half Genomför, and Krönet lies between them.
_Avoid_: Backdiagram, Kullediagram

**Stjärnkarta**: The visual of one Person: every Scope they are Ägare of in Pågående Projekt, shown as stars across Projekt. Where a Hill chart answers "how is this Projekt going?", a Stjärnkarta answers "what is this Person carrying?". A Projekt has no Stjärnkarta.
_Avoid_: Personvy, Min karta

**Utforskar**: The left half of the hill, Läge 0 up to Krönet: there are still unknowns to figure out about the Scope.
_Avoid_: Uppför, Uphill

**Genomför**: The right half of the hill, from Krönet down to Läge 100: every unknown is solved and what remains is doing the work.
_Avoid_: Nedför, Downhill

**Krönet**: The top of the hill, Läge 50, where a Scope passes from Utforskar to Genomför.
_Avoid_: Toppen

**Scope**: One part of a Projekt's work, shown as a dot on the Projekt's Hill chart.
_Avoid_: Del, Delområde

**Ägare**: The Person responsible for a Scope. Every Scope has exactly one. When a Person is removed, every Scope they own in a Projekt that is not Avslutat is handed to another Person; in Avslutade Projekt the removed Person stays Ägare. Not the same as the Projektledare or the Funktionsansvarig.
_Avoid_: Owner

**Projektledare**: The Person who leads a Projekt as a whole. A Projekt has at most one. Separate from the Ägare of its Scopes, though the Projektledare is the suggested Ägare when a Scope is added.
_Avoid_: Projektägare, Projektansvarig, Ägare

**Funktionsansvarig**: The Person responsible for a Funktionsområde as a whole. A Funktionsområde has at most one.
_Avoid_: Områdesägare, Ägare

**Läge**: Where a Scope sits on the hill, from 0 (the start of Utforskar) through Krönet at 50 to 100 (the end of Genomför, where its work is done).
_Avoid_: Position

**Stilla**: A Scope whose Läge has not changed for more days than the Stilla-gräns. A Scope at Läge 100, or in an Avslutat Projekt, is never Stilla. Written "1 stilla" when counted and "stilla i 21 d" for one Scope; spelled out as "Ingen rörelse på 21 dagar" only on the Hill chart.
_Avoid_: Fastnad, Inaktiv, Pausad

**Stilla-gräns**: How many days a Scope's Läge may stand still before it is Stilla. One value for all of Apogee, 6 days unless changed under Inställningar. Changing it takes a Signatur; Apogee shows who changed it last and when, but keeps no Historik of it.
_Avoid_: Stilla-tid, Tröskel, Gräns (on its own)

**Uppdatering**: One recorded edit made in Apogee to a Projekt's Hill chart or its Milstolpar, such as a Scope changing Läge, a Scope being added, renamed or removed, or a Milstolpe changing. What comes from Notion is never an Uppdatering. Records what changed, when, and the Signatur of whoever made it.
_Avoid_: Move, Change

**Person**: Someone on the organization's managed list of people (Personer). Every Ägare and every Signatur is a Person. Known by a name that no other Person has, regardless of letter case; renaming a Person changes that name everywhere, earlier Uppdateringar included. A removed Person becomes inaktiv: never erased and still named where they appear, but cannot be chosen until reactivated.
_Avoid_: Användare, Medlem, Konto

**Signatur**: The Person who says they are making an edit, so each Uppdatering shows who made it. Required for every Uppdatering, chosen from Personer, and remembered per device and browser. Separate from Ägare: the Signatur says who made an edit, the Ägare who is responsible for a Scope.
_Avoid_: Användare, Konto, Inloggning

**Historik**: All Uppdateringar of one Hill chart, oldest to newest. Never edited or shortened; the Hill chart is what you get by applying them in order.
_Avoid_: Log, Versioner

**Återställning**: An Uppdatering that puts the whole Hill chart back to how it looked right after an earlier Uppdatering. Everything since then is undone in one step, and still stays in the Historik.
_Avoid_: Rollback, Revert

**Ångra**: An Uppdatering that takes back one earlier Uppdatering and leaves later ones in place. Not possible if something it changed has been changed again since.
_Avoid_: Undo (in the UI)

**Borttagen**: A Projekt or Funktionsområde that has been taken away. Hidden, but kept whole and comes back by itself. A Projekt is Borttaget once it no longer comes from Notion, and a Funktionsområde once none of its Projekt does; either is back as soon as it does again.
_Avoid_: Raderad, Arkiverad

**Radera**: Erasing a Borttagen Projekt or Funktionsområde for good. Cannot be undone. Erasing a Funktionsområde erases every Projekt in it.
_Avoid_: Ta bort (which can be restored)

**Appetit**: The fixed time a Projekt or Funktionsområde is given, from its Startdatum to its Slutdatum. It is a budget, not an estimate. A Projekt or Funktionsområde may have none.
_Avoid_: Estimat, Deadline, Tidsram

**Milstolpe**: A named date within a Projekt or Funktionsområde, such as an acceptance test. It has only a name and a date.
_Avoid_: Delmål, Checkpoint

**Över tid**: A Projekt whose Slutdatum has passed without it being Avslutat, or a Funktionsområde whose Slutdatum has passed while any of its Projekt is not Avslutat. Passing the Slutdatum never makes it Avslutat on its own.
_Avoid_: Försenad, Sen
