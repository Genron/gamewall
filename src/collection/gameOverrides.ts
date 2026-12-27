import type {Collection, Item} from './types';

type GameOverrides = Readonly<Partial<Record<Item['id'], Readonly<Partial<Omit<Item, 'id'>>>>>>;

// Schlüssel sind BGG-IDs. Jeder Eintrag überschreibt nur die angegebenen Felder.
const germanOverrides: GameOverrides = {
  1115: {description: 'Poker wird mit einem üblichen Kartensatz aus 52 Karten gespielt. In manchen Varianten kommen Joker hinzu. Ziel ist es, den Pot zu gewinnen, in dem sich die Einsätze der Runde sammeln.'},
  1927: {description: 'Steigt in den Dungeon hinab und kämpft gegen die Monster, die euch dort begegnen.'},
  2223: {description: 'Wer seine Handkarten zuerst loswird, bekommt Punkte für die Karten, die die anderen noch auf der Hand haben. Reihum legt ihr eine Karte ab, die zur Farbe, Zahl oder Aufschrift der obersten Karte passt.'},
  6249: {description: 'Granada im Jahr 1278. Am Fuß der Sierra Nevada beginnt eines der bedeutendsten Bauvorhaben des spanischen Mittelalters: die Errichtung der Alhambra.'},
  9220: {description: 'Als Zwerge arbeitet ihr in einer Mine und sucht nach Gold.'},
  12942: {description: 'Ein Kartenspiel mit einfachen Regeln, bei dem jede Entscheidung zählt.'},
  15512: {description: 'In Diamant, auch als Incan Gold erschienen, wagt ihr euch in Minenschächte oder auf Dschungelpfade und deckt dabei Karten auf. Gefundene Edelsteine werden gleichmäßig verteilt. Was übrig bleibt, liegt auf der Karte.'},
  25821: {description: 'Ein kleines Dorf wird von Werwölfen heimgesucht. Alle bekommen eine geheime Rolle, etwa als Werwolf, Dorfbewohnerin oder Sonderfigur wie die Hexe, der Jäger oder die Seherin.'},
  28023: {description: 'In diesem taktischen Piratenrennen könnt ihr unterwegs Schätze sammeln und euch gegenseitig in die Quere kommen. Wer vorn mitfährt und zugleich lohnende Umwege findet, hat die besten Siegchancen.'},
  40398: {description: 'Sammelt drei vollständige Grundstücksgruppen. Mietforderungen und erzwungene Tauschgeschäfte können euren Vorsprung mit einer einzigen Karte zunichtemachen.'},
  105593: {description: 'Schummeln ist verboten? In diesem Kartenspiel gehört es dazu. Wer gewinnen will, muss sich womöglich etwas einfallen lassen, um Karten unbemerkt loszuwerden.'},
  121921: {description: 'Als Schiffbrüchige landet ihr auf einer einsamen Insel. Ihr baut einen Unterschlupf, sucht Nahrung und schützt euch vor wilden Tieren und den Launen des Wetters.'},
  123540: {description: 'Ihr reist auf der Tōkaidō, der Ostmeerstraße und einer der berühmtesten historischen Routen Japans.'},
  130592: {description: 'Eine Neuauflage von Clue, dem Krimispiel, das im Deutschen als Cluedo bekannt ist. Die Ausgabe erweitert den Kreis der Verdächtigen um eine neue Figur.'},
  131357: {description: 'Ihr steht an der Spitze einer Familie in einem italienischen Stadtstaat mit einem schwachen und korrupten Hof. Mit Bluff, Bestechung und Intrigen kämpft ihr um die Macht.'},
  135779: {description: 'Ein Partyspiel für fünf bis zehn Personen. Reihum gibt jemand eine Kategorie vor, wählt ein passendes Wort und verteilt kleine Tafeln an die übrigen Mitspielenden, die als Künstler antreten.'},
  158899: {description: 'Am 11. Juli 1899 verlässt der Union Pacific Express um zehn Uhr morgens mit 47 Fahrgästen Folsom in New Mexico. Wenige Minuten später fallen Schüsse, und auf dem Dach sind hastige Schritte zu hören.'},
  160477: {description: 'Ein abstraktes Duell ohne verdeckte Informationen und mit zufällig bestimmter Ausgangslage. Auf einem Feld mit fünf mal fünf Feldern beginnt jede Seite mit fünf Figuren, darunter eine Hauptfigur in der Mitte.'},
  169654: {description: 'Eine Gruppe knapp bei Kasse versucht, aus versunkenen Ruinen Schätze zu bergen. Alle tauchen auf eigene Rechnung, müssen sich aber ein einziges gemietetes U-Boot teilen.'},
  178900: {description: 'Zwei gegnerische Geheimdienstchefs kennen die Identitäten von 25 Agenten. Ihre Teams sehen nur deren Decknamen, einzelne Wörter wie „Krankheit“, „Deutschland“ oder „Karotte“.'},
  180020: {description: 'Im Kartenspiel sind Viren aus dem Labor entkommen. Wer zuerst einen gesunden Körper zusammenstellt und die anderen dabei ausbremst, gewinnt.'},
  199792: {description: 'Unter hohen Bäumen, zwischen mäandernden Bächen und moosigen Höhlen wächst im Tal von Everdell eine Gemeinschaft von Waldtieren. Jetzt ist es an der Zeit, neues Land zu besiedeln und weitere Städte zu gründen.'},
  206915: {description: 'Endlich habt ihr den Tempel und seinen gewaltigen Goldschatz erreicht. Doch wer weiß, ob euch dort sagenhafter Reichtum oder der Untergang erwartet?'},
  228855: {description: 'Das Königreich ist in großer Gefahr. Mächtige Feinde wollen die unheiligen Wesen wieder zum Leben erwecken, die eure Gruppe gerade besiegt hat.'},
  240980: {description: 'Im stillen Dorf Ravenswood Bluff ist ein Dämon unter euch. Als um Mitternacht ein heftiges Gewitter über das Dorf zieht, hallt ein markerschütternder Schrei durch die Nacht.'},
  241724: {description: 'In den Jahren nach einer großen Seuche gründet ihr ein neues mittelalterliches Dorf. Die vielen Verluste stellen die Überlebenden vor große Herausforderungen.'},
  245655: {description: 'Ihr vertretet die Adelshäuser, die das Königreich Ankist regieren. Eure Entscheidungen verändern den Stapel mit Ereigniskarten und führen die Geschichte über verschiedene Pfade zu unterschiedlichen Enden.'},
  284083: {description: 'In diesem kooperativen Stichspiel brecht ihr als Astronautenteam zu einer ungewissen Weltraummission auf. Was steckt hinter den Gerüchten über den unbekannten Planeten?'},
  307002: {description: 'Ein kooperatives Fantasy-Kartenspiel für eine bis vier Personen, das mit einem gewöhnlichen Kartensatz gespielt wird. Gemeinsam tretet ihr gegen zwölf mächtige Gegner an.'},
  311322: {description: 'Ein Partyspiel für Familie, Freunde und Viehdiebe. Denkt wie die Herde und schreibt dieselben Antworten auf wie die anderen.'},
  331265: {description: 'Die Big Box enthält Port Royal, seine beiden Erweiterungen, die Promokarte „Der Spieler“ und das eigenständige Spiel „Port Royal: Unterwegs!“. Diese Ausgabe hat eine neue grafische Gestaltung.'},
  331685: {description: 'In diesem halbkooperativen Spiel müsst ihr gemeinsam eine bestimmte Geldsumme zusammenbekommen. Das Geld ist unter den Mitspielenden verteilt.'},
  333255: {description: 'In diesem asymmetrischen, kooperativen Spiel verteidigt ihr als Monster eure mühsam angehäuften Schätze. Scharen plündernder Möchtegernhelden dringen ein, um euch alles wegzunehmen.'},
  334986: {description: 'Ein kooperatives Spiel über Klimaschutz. Ihr vertretet Weltmächte und setzt politische Maßnahmen und Technologien ein, um die Erderwärmung zu bremsen und eure Gesellschaften widerstandsfähiger gegen Krisen zu machen.'},
  336755: {description: 'King of Tokyo in einer großen Sammlung. Als Monster wetteifert ihr darum, wer die Stadt Tokio beherrscht.'},
  343282: {description: 'Diese Ausgabe enthält alles für eine erste Partie Exploding Kittens. Für erfahrene Gruppen gibt es außerdem ausgewählte Karten aus den Erweiterungen und Rezepthefte mit mehr als einem Dutzend zusätzlicher Spielmodi.'},
  345584: {description: 'Ihr beschwört Mischwesen und schickt sie in den Kampf. Bei jeder Beschwörung kann euer Gegenüber einen Mindbug einsetzen und die Kontrolle über das Wesen übernehmen. Selbst starke Karten können euch zum falschen Zeitpunkt zum Verhängnis werden.'},
  356033: {description: 'In Galecrest folgen Luftpiraten dem Wind auf der Suche nach Abenteuern, Schätzen und Ruhm. Als Admiräle befehligt ihr eine bunt gemischte Besatzung, während eure Rivalen mit ihren eigenen Schiffen auf Beutezug gehen.'},
  360177: {description: 'Ein Kartenspiel über all die Aufgaben, die wir lieber auf später verschieben. Hier kann sich Aufschieben sogar auszahlen.'},
  366013: {description: 'Mit den Karten auf der Hand steuert ihr eure Rennwagen durch packende Rennen. Kämpft um die beste Position und dosiert das Tempo, damit der Motor auf dem Weg ins Ziel nicht überhitzt.'},
  372559: {description: 'Ein lockeres Spiel, bei dem ihr euer Würfelglück auf die Probe stellt. Wenn ihr am Zug seid, würfelt ihr und legt die Würfel auf Hundekarten.'},
  381249: {description: 'Schneewittchen, die kleine Meerjungfrau, Aschenputtel und andere Märchenprinzessinnen feiern fünf Tage lang. Uneingeladene Märchenprinzen versuchen, sich auf den Ball zu schleichen und ihnen Heiratsanträge zu machen.'},
  382158: {description: 'Was für ein Frevel! Diese kleinen Sterblichen wagen es, andere Götter zu verehren?'},
  399941: {description: 'Vom Gebirge bis zu den geschäftigen Fischerdörfern der Earthquake Fish Bay fließt ein Strom, an dem Händler ihr Glück machen und mit Rokugans Elite in Kontakt kommen. Wird euer Clan zur einflussreichsten Macht am Goldfluss?'},
  400498: {description: 'Ein Echtzeitspiel, in dem ihr mit Plättchen zielt. Anschließend fotografiert ihr das Spielfeld mit dem Smartphone, und die App wertet das Gefecht aus. Wählt eure Fraktion und tretet in der Arena an.'},
  402283: {description: 'Die Königin lädt heute Abend zu einem Bankett. Alle werden dort sein. Wer schafft es, am Hof einen guten Eindruck zu hinterlassen?'},
  406652: {description: '>? >Sicht flackert … blinzeln?'},
  413246: {description: 'Eine Bombe voller Drähte, und der Countdown läuft bereits. Wen ruft ihr jetzt zur Hilfe?'},
  414107: {description: 'Willkommen im Ratcity Casino! Hier treffen sich Ratten, Wiesel und allerlei andere Nager zu einer Partie Ratjack.'},
  416851: {description: 'In Castle Combo baut ihr mit Karten eine eigene Auslage auf. Der einfache Einstieg lässt Raum für taktische Entscheidungen.'},
  423517: {description: 'Ein magisches Märchenbuch erzählt eine Geschichte in drei Kapiteln. In diesem Stichspiel erlebt ihr sie in drei Phasen. Zu Beginn wählt ihr eine eurer acht Handkarten und reicht den Rest im Uhrzeigersinn weiter.'},
};

export function applyGameOverrides(items: Collection, overrides: GameOverrides = germanOverrides): Collection {
  return items.map(item => {
    const override = overrides[item.id];
    if (!override) return item;
    const fields = Object.entries(override).filter(([, value]) => value !== undefined);
    return {...item, ...Object.fromEntries(fields)};
  });
}
