const assert = require('node:assert/strict');
const E = require('../engine.js');

const eq = (actual, expected, label) => assert.equal(String(actual), String(expected), label);

// Fórmulas de referência e casos conhecidos.
eq(E.factorial(0), 1n, '0! = 1');
eq(E.factorial(1), 1n, '1! = 1');
eq(E.factorial(5), 120n, '5! = 120');
eq(E.permutation(6), 720n, 'P(6) = 720');
eq(E.arrangement(5, 3), 60n, 'A(5,3) = 60');
eq(E.combination(5, 3), 10n, 'C(5,3) = 10');
eq(E.repeatedArrangement(10, 3), 1000n, 'AR(10,3) = 1000');
eq(E.repeatedCombination(4, 3), 20n, 'CR(4,3) = 20');
eq(E.repeatedPermutation([3, 2]), 10n, 'ARARA tem 10 anagramas');
eq(E.repeatedPermutation([3, 2, 1]), 60n, 'BANANA tem 60 anagramas');
eq(E.repeatedPermutation([2, 2, 1]), 30n, 'MASSA tem 30 anagramas');
eq(E.circularPermutation(4), 6n, 'Pc(4) = 6');
eq(E.productCounts([3, 2, 4]), 24n, 'PFC com três etapas');
eq(E.combination(6, 0), 1n, 'C(n,0) = 1');
eq(E.combination(6, 6), 1n, 'C(n,n) = 1');
eq(E.arrangement(6, 0), 1n, 'A(n,0) = 1');
eq(E.repeatedArrangement(5, 0), 1n, 'n^0 = 1');

// Validação de domínio e parâmetros.
assert.throws(() => E.factorial(-1), RangeError);
assert.throws(() => E.arrangement(3, 4), RangeError);
assert.throws(() => E.combination(3, 4), RangeError);
assert.throws(() => E.circularPermutation(0), RangeError);
assert.throws(() => E.repeatedCombination(0, 2), RangeError);
assert.throws(() => E.productCounts([3, -1]), RangeError);

// A interpretação aceita valores e expressões inteiras equivalentes.
eq(E.normalizeAnswer('120'), 120n, 'inteiro simples');
eq(E.normalizeAnswer('1.200'), 1200n, 'separador de milhar brasileiro');
eq(E.normalizeAnswer('1 200'), 1200n, 'espaço como separador');
eq(E.normalizeAnswer('5!'), 120n, 'fatorial digitado');
eq(E.normalizeAnswer('10!/(2!*3!)'), 302400n, 'expressão com fatoriais');
eq(E.normalizeAnswer('4^3'), 64n, 'potência');
eq(E.normalizeAnswer('(3+2)*4'), 20n, 'parênteses e precedência');
eq(E.normalizeAnswer('12/3'), 4n, 'divisão inteira');
assert.throws(() => E.normalizeAnswer('12/5'), /resultado inteiro/);
assert.throws(() => E.normalizeAnswer('2,5'), /inteiros/);
assert.throws(() => E.normalizeAnswer('abc'), /Use apenas/);
assert.throws(() => E.normalizeAnswer('1/0'), /zero/);

// Todas as famílias geram questões completas com resposta previamente calculada.
for (const topic of E.TOPICS) {
  for (const difficulty of ['iniciante', 'intermediario', 'avancado']) {
    for (let i = 0; i < 80; i++) {
      const q = E.makeQuestion(topic.id, difficulty);
      assert.ok(q.statement && q.statement.length > 20, `${topic.id}: enunciado presente`);
      assert.ok(q.answer !== undefined && /^\d+$/.test(q.answer), `${topic.id}: resposta inteira`);
      assert.ok(E.METHODS.some(method => method.id === q.method), `${topic.id}: método válido`);
      assert.ok(q.expression && E.normalizeAnswer(q.expression) === BigInt(q.answer), `${topic.id}: expressão da solução confere`);
      assert.equal(new Set(q.choices).size, 4, `${topic.id}: quatro alternativas distintas`);
      if (q.kind === 'choice') assert.ok(q.choices.includes(q.answer), `${topic.id}: alternativa correta incluída`);
      const answer = BigInt(q.answer);
      assert.ok(answer >= 0n, `${topic.id}: contagem não negativa`);
      const diagnosis = E.diagnose(q, q.method, answer, q.answer);
      assert.equal(diagnosis, null, `${topic.id}: resposta calculada aceita`);
      const wrongMethod = E.METHODS.find(method => method.id !== q.method).id;
      assert.equal(E.diagnose(q, wrongMethod, answer, q.answer).type, 'method', `${topic.id}: diagnóstico do método`);
      assert.equal(E.diagnose(q, q.method, answer + 1n, String(answer + 1n)).type, 'calculation', `${topic.id}: diagnóstico do cálculo`);
    }
  }
}

console.log('OK: 24 verificações de referência/domínio + 2.880 questões geradas e validadas + parser de expressões.');
