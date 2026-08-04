/** Auto-resolved MLB person IDs for HR league seed hitters (statsapi.mlb.com). */
export const MLB_PERSON_IDS: Record<string, number> = {
  "m1": 660271, // Shohei Ohtani
  "m2": 592450, // Aaron Judge
  "m3": 677951, // Bobby Witt Jr.
  "m4": 683002, // Gunnar Henderson
  "m5": 605141, // Mookie Betts
  "m6": 518692, // Freddie Freeman
  "m7": 665742, // Juan Soto
  "m8": 575929, // Willson Contreras (STL)
  "m9": 668939, // Adley Rutschman
  "m10": 665489, // Vladimir Guerrero Jr.
  "m11": 543760, // Marcus Semien
  "m12": 514888, // Jose Altuve
  "m13": 646240, // Rafael Devers
  "m14": 608070, // José Ramírez
  "m15": 607208, // Trea Turner
  "m16": 670541, // Yordan Alvarez
  "m17": 660670, // Ronald Acuña Jr.
  "m24": 608369, // Corey Seager
  "m25": 624413, // Pete Alonso
  "m26": 606466, // Ketel Marte
  "m27": 608324, // Alex Bregman
  "m28": 669257, // Will Smith
  "m29": 663728, // Cal Raleigh
  "m32": 547180, // Bryce Harper
  "m33": 545361, // Mike Trout
  "m34": 682829, // Elly De La Cruz
  "m35": 683679, // Jesus Rodriguez
  "m38": 650402, // Gleyber Torres
  "m39": 571448, // Nolan Arenado
  "m41": 521692, // Salvador Perez
  "m42": 592663, // J.T. Realmuto
  "m43": 650490, // Yandy Díaz (TB)
  "m44": 663886, // Tyler Stephenson
  "m45": 543309, // Kyle Higashioka
  "m46": 681807, // David Fry
  "m47": 681351, // Logan O'Hoppe
  "m48": 682626, // Francisco Alvarez
  "m49": 672515, // Gabriel Moreno
  "m50": 696100, // Hunter Goodman
  "m51": 621566, // Matt Olson
  "m52": 572233, // Christian Walker
  "m53": 647304, // Josh Naylor
  "m54": 467793, // Carlos Santana
  "m55": 663624, // Ryan Mountcastle
  "m56": 673237, // Yainer Diaz (HOU)
  "m57": 666018, // Jonathan Aranda
  "m58": 663993, // Nathaniel Lowe
  "m59": 519203, // Anthony Rizzo
  "m60": 502671, // Paul Goldschmidt
  "m61": 671213, // Triston Casas
  "m62": 686469, // Vinnie Pasquantino
  "m63": 645277, // Ozzie Albies
  "m64": 643446, // Jeff McNeil
  "m65": 681082, // Bryson Stott
  "m66": 665926, // Andrés Giménez
  "m67": 663538, // Nico Hoerner
  "m68": 664040, // Brandon Lowe
  "m69": 650333, // Luis Arraez
  "m70": 630105, // Jake Cronenworth
  "m71": 680869, // Zack Gelof
  "m72": 621028, // Kevin Newman
  "m73": 680977, // Brendan Donovan
  "m74": 669242, // Tommy Edman
  "m75": 592518, // Manny Machado
  "m76": 663586, // Austin Riley
  "m77": 673962, // Josh Jung
  "m78": 670623, // Isaac Paredes
  "m79": 641857, // Ryan McMahon
  "m80": 553993, // Eugenio Suárez
  "m81": 672580, // Maikel Garcia
  "m82": 666624, // Christopher Morel
  "m83": 600869, // Jeimer Candelario
  "m84": 664761, // Alec Bohm
  "m85": 656305, // Matt Chapman
  "m86": 676609, // José Caballero
  "m87": 596019, // Francisco Lindor
  "m88": 682928, // CJ Abrams
  "m89": 666182, // Bo Bichette
  "m90": 593428, // Xander Bogaerts
  "m91": 621020, // Dansby Swanson
  "m92": 642715, // Willy Adames
  "m93": 665833, // Oneil Cruz
  "m94": 672695, // Geraldo Perdomo
  "m95": 700247, // Jose Pena Jr.
  "m96": 683011, // Anthony Volpe
  "m97": 687263, // Zach Neto
  "m98": 596115, // Trevor Story
  "m99": 641487, // J.P. Crawford
  "m100": 678662, // Ezequiel Tovar
  "m101": 663656, // Kyle Tucker
  "m102": 665487, // Fernando Tatis Jr.
  "m103": 682998, // Corbin Carroll
  "m104": 694192, // Jackson Chourio
  "m105": 694671, // Wyatt Langford
  "m106": 673357, // Luis Robert Jr.
  "m107": 681715, // Heriberto Hernández
  "m108": 668804, // Bryan Reynolds
  "m109": 592885, // Christian Yelich
  "m110": 673548, // Seiya Suzuki
  "m111": 664023, // Ian Happ
  "m112": 682985, // Riley Greene
  "m113": 680776, // Jarren Duran
  "m114": 656775, // Cedric Mullins
  "m115": 623993, // Anthony Santander
  "m116": 607043, // Brandon Nimmo
  "m117": 516782, // Starling Marte
  "m118": 543807, // George Springer
  "m119": 671739, // Michael Harris II
  "m120": 668227, // Randy Arozarena
  "m121": 701538, // Jackson Merrill
  "m122": 671732, // Lawrence Butler
  "m123": 695578, // James Wood
  "m124": 691718, // Pete Crow-Armstrong
  "m125": 671218, // Heliot Ramos
  "m126": 592206, // Nick Castellanos
  "m127": 656941, // Kyle Schwarber
  "m128": 686668, // Brenton Doyle
  "m129": 502054, // Tommy Pham
  "m130": 624424, // Michael Conforto
  "m186": 641355, // Cody Bellinger
  "m187": 669127, // Shea Langeliers
  "m188": 667670, // Brent Rooker
  "m189": 669394, // Jake Burger
  "m190": 669134, // Luis Campusano
  "m191": 542303, // Marcell Ozuna
  "m192": 668715, // Spencer Steer
  "m193": 663697, // Jonathan India
  "m194": 668930, // Brice Turang
  "m195": 661388, // William Contreras (MIL)
  "m196": 669003, // Garrett Mitchell
  "m197": 673490, // Ha-Seong Kim
  "m198": 678877, // Jhonkensy Noel
  "m199": 690993, // Colt Keith
  "m200": 679529, // Spencer Torkelson
};

export function mlbIdForSeed(seedId: string): number | null {
  return MLB_PERSON_IDS[seedId] ?? null;
}
