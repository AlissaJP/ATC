// Les trois dictionnaires, pour le serveur et les tests uniquement (audit A-35) : importer ce module depuis
// un composant client renverrait l'anglais et l'espagnol à chaque visiteur.
import fr from "./dictionnaires/fr.json";
import en from "./dictionnaires/en.json";
import es from "./dictionnaires/es.json";
import { enregistrerDictionnaire } from "./traduire";

export const dictionnaires = { fr, en, es } as const;

enregistrerDictionnaire("en", en);
enregistrerDictionnaire("es", es);
