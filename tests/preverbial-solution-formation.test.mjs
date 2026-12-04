import assert from 'node:assert/strict';
import test from 'node:test';
import { formationFor, solutionData } from '../public/apps/modificacion-preverbial/solution.mjs';
import { rounds } from '../public/apps/modificacion-preverbial/banco.mjs';

test('la solución consulta el preverbio del lema, también cuando hay asimilación o cambio vocálico', () => {
  assert.deepEqual(formationFor({ form: 'proferunt', lemma: 'profero', base: 'fero' }),
    { kind: 'preverb', label: 'Preverbio', prefix: 'pro' });
  assert.deepEqual(formationFor({ form: 'acceptis', lemma: 'accipio', base: 'capio' }),
    { kind: 'preverb', label: 'Preverbio', prefix: 'ad' });
  const june = rounds.find(round => round.id === 'pau-cv-2025-junio');
  assert.deepEqual(solutionData(june).bases.map(prompt => prompt.formation.prefix), ['pro', 'dis']);
});

test('las formas simples y los componentes especiales no se presentan como preverbios', () => {
  assert.deepEqual(formationFor({ form: 'pugnatum', lemma: 'pugno', base: 'pugno' }), { kind: 'simple' });
  assert.deepEqual(formationFor({ lemma: 'volo', base: 'volo-querer' }), { kind: 'simple' });
  assert.deepEqual(formationFor({ lemma: 'malo', base: 'volo-querer' }),
    { kind: 'component', label: 'Componente', prefix: 'magis' });
  assert.deepEqual(formationFor({ lemma: 'nolo', base: 'volo-querer' }),
    { kind: 'component', label: 'Componente', prefix: 'non' });
});

test('no se inventan prefijos para lemas o familias que no figuran en el banco', () => {
  assert.equal(formationFor({ lemma: 'nonprofero', base: 'fero' }), null);
  assert.equal(formationFor({ lemma: 'profero', base: 'inexistente' }), null);
});
