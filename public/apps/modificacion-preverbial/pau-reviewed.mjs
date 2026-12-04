// Datos cotejados con los exámenes oficiales de la Generalitat Valenciana.
// sourceGroups conserva todas las alternativas del ejercicio; prompts y words
// presentan una solución posible con las familias del banco de ScholaClassica.
export const reviewedPauRounds = [
  {
    id: 'pau-cv-2021-junio',
    kind: 'exam',
    label: 'Junio 2021',
    source: 'https://universitats.gva.es/documents/389338055/389340465/Examen+LAT+JUNY+2021.pdf/089038ba-f278-4ada-a1df-d6c2e0fcd1f8?t=1781007398441',
    exam: {
      year: 2021, session: 'junio', reserve: false, region: 'Comunitat Valenciana',
      sourceGroups: [
        { count: 3, options: [
          { form: 'adduxerat', lemma: 'adduco', base: 'duco' },
          { form: 'pertulit', lemma: 'perfero', base: 'fero' },
        ] },
        { count: 2, options: [
          { form: 'procedunt', lemma: 'procedo', base: 'cedo' },
          { form: 'expugnavit', lemma: 'expugno', base: 'pugno' },
        ] },
      ],
    },
    prompts: [
      { form: 'adduxerat', lemma: 'adduco', base: 'duco', model: ['deduco', 'conduco', 'traduco'] },
      { form: 'procedunt', lemma: 'procedo', base: 'cedo', model: ['accedo', 'concedo'] },
    ],
    words: ['deducir', 'deducción', 'deductivo', 'acceder', 'concesión'],
  },
  {
    id: 'pau-cv-2021-julio',
    kind: 'exam',
    label: 'Julio 2021',
    source: 'https://universitats.gva.es/documents/389338055/389340459/Examen+LAT+JULIOL+2021.pdf/bbf5eb1a-c51b-4005-ae45-7750ff63c700?t=1781007398660',
    exam: {
      year: 2021, session: 'julio', reserve: false, region: 'Comunitat Valenciana',
      sourceGroups: [
        { count: 3, options: [
          { form: 'dimiserunt', lemma: 'dimitto', base: 'mitto' },
          { form: 'successit', lemma: 'succedo', base: 'cedo' },
        ] },
        { count: 2, options: [
          { form: 'continerent', lemma: 'contineo', base: 'teneo' },
          { form: 'composuit', lemma: 'compono', base: 'pono' },
        ] },
      ],
    },
    prompts: [
      { form: 'dimiserunt', lemma: 'dimitto', base: 'mitto', model: ['admitto', 'emitto', 'permitto'] },
      { form: 'continerent', lemma: 'contineo', base: 'teneo', model: ['abstineo', 'retineo'] },
    ],
    words: ['permitir', 'emisión', 'admisible', 'abstinencia', 'retener'],
  },
  {
    id: 'pau-cv-2022-junio',
    kind: 'exam',
    label: 'Junio 2022',
    source: 'https://universitats.gva.es/documents/389338055/389340477/Examen+LAT+juny+22.pdf/28d42a5a-3bca-3332-4490-facd85846386?t=1781007398312',
    exam: {
      year: 2022, session: 'junio', reserve: false, region: 'Comunitat Valenciana',
      sourceGroups: [
        { count: 3, options: [
          { form: 'contulerat', lemma: 'confero', base: 'fero' },
          { form: 'interficiuntur', lemma: 'interficio', base: 'facio' },
        ] },
        { count: 2, options: [
          { form: 'positum', lemma: 'pono', base: 'pono' },
          { form: 'decepti', lemma: 'decipio', base: 'capio' },
        ] },
      ],
    },
    prompts: [
      { form: 'contulerat', lemma: 'confero', base: 'fero', model: ['confero', 'differo', 'praefero'] },
      { form: 'positum', lemma: 'pono', base: 'pono', model: ['compono', 'impono'] },
    ],
    words: ['conferir', 'diferencia', 'preferente', 'componer', 'imposición'],
  },
  {
    id: 'pau-cv-2022-julio',
    kind: 'exam',
    label: 'Julio 2022',
    source: 'https://universitats.gva.es/documents/389338055/389340492/Examen+LAT+Juliol+22.pdf/c2283b12-10dc-2551-3cc9-644bea6bf398?t=1781007397964',
    exam: {
      year: 2022, session: 'julio', reserve: false, region: 'Comunitat Valenciana',
      sourceGroups: [
        { count: 3, options: [
          { form: 'recipit', lemma: 'recipio', base: 'capio' },
          { form: 'expugnant', lemma: 'expugno', base: 'pugno' },
        ] },
        { count: 2, options: [
          { form: 'complevit', lemma: 'compleo', base: 'pleo' },
          { form: 'ducit', lemma: 'duco', base: 'duco' },
        ] },
      ],
    },
    prompts: [
      { form: 'recipit', lemma: 'recipio', base: 'capio', model: ['accipio', 'recipio', 'incipio'] },
      { form: 'complevit', lemma: 'compleo', base: 'pleo', model: ['compleo', 'suppleo'] },
    ],
    words: ['aceptar', 'recepción', 'incipiente', 'completo', 'suplir'],
  },
  {
    id: 'pau-cv-2023-junio',
    kind: 'exam',
    label: 'Junio 2023',
    source: 'https://universitats.gva.es/documents/389338055/389340513/Examen+Junio2023+LAT.pdf/c126b567-8418-93be-98e9-6eda100568b0?t=1781007397843',
    exam: {
      year: 2023, session: 'junio', reserve: false, region: 'Comunitat Valenciana',
      sourceGroups: [
        { count: 3, options: [
          { form: 'pervenit', lemma: 'pervenio', base: 'venio' },
          { form: 'sequebatur', lemma: 'sequor', base: 'sequor' },
        ] },
        { count: 2, options: [
          { form: 'refectus', lemma: 'reficio', base: 'facio' },
          { form: 'vastavit', lemma: 'vasto', base: 'vasto' },
        ] },
      ],
    },
    prompts: [
      { form: 'pervenit', lemma: 'pervenio', base: 'venio', model: ['convenio', 'invenio', 'praevenio'] },
      { form: 'refectus', lemma: 'reficio', base: 'facio', model: ['perficio', 'conficio'] },
    ],
    words: ['prevenir', 'invención', 'perfeccionar', 'perfección', 'perfecto'],
  },
  {
    id: 'pau-cv-2023-julio',
    kind: 'exam',
    label: 'Julio 2023',
    source: 'https://universitats.gva.es/documents/389338055/389340525/Examen+Julio+2023+LAT.pdf/e1181a72-eb46-e76e-2f6c-34f97d34cea4?t=1781007397721',
    exam: {
      year: 2023, session: 'julio', reserve: false, region: 'Comunitat Valenciana',
      sourceGroups: [
        { count: 3, options: [
          { form: 'traduxerat', lemma: 'traduco', base: 'duco' },
          { form: 'dimissi', lemma: 'dimitto', base: 'mitto' },
        ] },
        { count: 2, options: [
          { form: 'vocant', lemma: 'voco', base: 'voco' },
          { form: 'commisso', lemma: 'committo', base: 'mitto' },
        ] },
      ],
    },
    prompts: [
      { form: 'traduxerat', lemma: 'traduco', base: 'duco', model: ['deduco', 'conduco', 'traduco'] },
      { form: 'vocant', lemma: 'voco', base: 'voco', model: ['convoco', 'revoco'] },
    ],
    words: ['deducir', 'deducción', 'deductivo', 'convocar', 'revocación'],
  },
  {
    id: 'pau-cv-2024-junio',
    kind: 'exam',
    label: 'Junio 2024',
    source: 'https://universitats.gva.es/documents/389338055/389340552/Examen+LATI+Junio+2024.pdf/c4451402-6fea-4cc5-e2f8-0ce1db9fffa7?t=1781007397578',
    exam: {
      year: 2024, session: 'junio', reserve: false, region: 'Comunitat Valenciana',
      sourceGroups: [
        { count: 3, options: [
          { form: 'pervenit', lemma: 'pervenio', base: 'venio' },
          { form: 'acceptam', lemma: 'accipio', base: 'capio' },
        ] },
        { count: 2, options: [
          { form: 'defecerant', lemma: 'deficio', base: 'facio' },
          { form: 'abstinuere', lemma: 'abstineo', base: 'teneo' },
        ] },
      ],
    },
    prompts: [
      { form: 'pervenit', lemma: 'pervenio', base: 'venio', model: ['advenio', 'convenio', 'intervenio'] },
      { form: 'defecerant', lemma: 'deficio', base: 'facio', model: ['deficio', 'sufficio'] },
    ],
    words: ['intervenir', 'adviento', 'hacer', 'defecto', 'suficiente'],
  },
  {
    id: 'pau-cv-2024-julio',
    kind: 'exam',
    label: 'Julio 2024',
    source: 'https://universitats.gva.es/documents/389338055/389340561/Examen+LATI+Julio+2024.pdf/8496bec9-957f-c3eb-7ec2-f81f61a5889d?t=1781007397498',
    exam: {
      year: 2024, session: 'julio', reserve: false, region: 'Comunitat Valenciana',
      sourceGroups: [
        { count: 3, options: [
          { form: 'differunt', lemma: 'differo', base: 'fero' },
          { form: 'facit', lemma: 'facio', base: 'facio' },
        ] },
        { count: 2, options: [
          { form: 'ducit', lemma: 'duco', base: 'duco' },
          { form: 'mittit', lemma: 'mitto', base: 'mitto' },
        ] },
      ],
    },
    prompts: [
      { form: 'differunt', lemma: 'differo', base: 'fero', model: ['confero', 'differo', 'praefero'] },
      { form: 'ducit', lemma: 'duco', base: 'duco', model: ['deduco', 'traduco'] },
    ],
    words: ['conferir', 'diferencia', 'preferente', 'deducción', 'traducir'],
  },
];
