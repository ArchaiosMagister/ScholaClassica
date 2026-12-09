// Notas por relación léxica, no por parecido gráfico. Allen & Greenough §§15–17, 204, 267.
const notes = {
  "facio:afficio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino.",
    "Asimilación total: d → f ante f (ff)."
  ],
  "facio:conficio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino.",
    "Variante del preverbio: cum → con-."
  ],
  "facio:deficio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino."
  ],
  "facio:efficio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino.",
    "Asimilación de ex- ante f (ef-)."
  ],
  "facio:inficio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino."
  ],
  "facio:interficio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino."
  ],
  "facio:perficio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino."
  ],
  "facio:praeficio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino."
  ],
  "facio:reficio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino."
  ],
  "facio:sufficio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino.",
    "Asimilación total: b → f ante f (ff)."
  ],
  "capio:accipio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino.",
    "Asimilación total: d → c ante c (cc)."
  ],
  "capio:recipio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino."
  ],
  "capio:concipio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino."
  ],
  "capio:decipio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino."
  ],
  "capio:excipio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino."
  ],
  "capio:incipio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino."
  ],
  "capio:intercipio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino."
  ],
  "capio:percipio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino."
  ],
  "capio:praecipio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino."
  ],
  "capio:suscipio": [
    "Apofonía: a → i en el tema de presente y a → e en el de supino.",
    "Variante histórica sus- de sub-."
  ],
  "teneo:abstineo": [
    "Apofonía: e → i en el tema de presente.",
    "Variante del preverbio: abs-."
  ],
  "teneo:attineo": [
    "Apofonía: e → i en el tema de presente.",
    "Asimilación total: d → t ante t (tt)."
  ],
  "teneo:contineo": [
    "Apofonía: e → i en el tema de presente."
  ],
  "teneo:detineo": [
    "Apofonía: e → i en el tema de presente."
  ],
  "teneo:distineo": [
    "Apofonía: e → i en el tema de presente."
  ],
  "teneo:obtineo": [
    "Apofonía: e → i en el tema de presente."
  ],
  "teneo:pertineo": [
    "Apofonía: e → i en el tema de presente."
  ],
  "teneo:retineo": [
    "Apofonía: e → i en el tema de presente."
  ],
  "teneo:sustineo": [
    "Apofonía: e → i en el tema de presente.",
    "Variante histórica sus- de sub-."
  ],
  "habeo:adhibeo": [
    "Apofonía: a → i en el tema de presente."
  ],
  "habeo:cohibeo": [
    "Apofonía: a → i en el tema de presente."
  ],
  "habeo:exhibeo": [
    "Apofonía: a → i en el tema de presente."
  ],
  "habeo:inhibeo": [
    "Apofonía: a → i en el tema de presente."
  ],
  "habeo:prohibeo": [
    "Apofonía: a → i en el tema de presente."
  ],
  "habeo:debeo": [
    "Contracción histórica de de- y el tema debilitado; no es una simple asimilación."
  ],
  "fero:affero": [
    "Asimilación total: d → f ante f (ff)."
  ],
  "fero:differo": [
    "Asimilación total: s → f ante f (ff)."
  ],
  "fero:offero": [
    "Asimilación total: b → f ante f (ff)."
  ],
  "fero:suffero": [
    "Asimilación total: b → f ante f (ff)."
  ],
  "fero:effero": [
    "Asimilación de ex- ante f (ef-)."
  ],
  "mitto:committo": [
    "Variante com- de cum ante m (mm)."
  ],
  "mitto:dimitto": [
    "Variante di- de dis-."
  ],
  "mitto:emitto": [
    "Variante e- de ex-."
  ],
  "pono:compono": [
    "Variante com- de cum ante p."
  ],
  "pono:impono": [
    "Asimilación parcial: n → m ante p."
  ],
  "pono:oppono": [
    "Asimilación total: b → p ante p (pp)."
  ],
  "pono:suppono": [
    "Asimilación total: b → p ante p (pp)."
  ],
  "pugno:impugno": [
    "Asimilación parcial: n → m ante p."
  ],
  "pugno:oppugno": [
    "Asimilación total: b → p ante p (pp)."
  ],
  "traho:attraho": [
    "Asimilación total: d → t ante t (tt)."
  ],
  "cedo:accedo": [
    "Asimilación total: d → c ante c (cc)."
  ],
  "cedo:succedo": [
    "Asimilación total: b → c ante c (cc)."
  ],
  "curro:occurro": [
    "Asimilación total: b → c ante c (cc)."
  ],
  "curro:succurro": [
    "Asimilación total: b → c ante c (cc)."
  ],
  "curro:concurro": [
    "Variante del preverbio: cum → con-."
  ],
  "maneo:immaneo": [
    "Asimilación de la nasal: n → m ante m (mm)."
  ],
  "misceo:immisceo": [
    "Asimilación de la nasal: n → m ante m (mm)."
  ],
  "misceo:commisceo": [
    "Variante com- de cum ante m (mm)."
  ],
  "moveo:commoveo": [
    "Variante com- de cum ante m (mm)."
  ],
  "duco:traduco": [
    "Variante tra- de trans-; no es una apofonía."
  ],
  "caedo:occido": [
    "Apofonía: ae → i. Asimilación total: b → c ante c (cc). No confundir con occido de cado."
  ],
  "cado:accido": [
    "Apofonía: a → i en el tema de presente.",
    "Asimilación total: d → c ante c (cc)."
  ],
  "cado:incido": [
    "Apofonía: a → i en el tema de presente."
  ]
};
export const formationNotesFor = ({base, lemma}) => notes[base + ':' + lemma] ?? [];
