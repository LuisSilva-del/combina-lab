(function (root) {
  'use strict';

  const METHODS = [
    { id: 'pfc', label: 'Princípio Fundamental da Contagem', short: 'PFC', formula: 'Multiplique as etapas; some casos alternativos.' },
    { id: 'factorial', label: 'Fatorial', short: 'Fatorial', formula: 'n! = n · (n − 1) · ... · 1' },
    { id: 'permutation', label: 'Permutação simples', short: 'Permutação', formula: 'P(n) = n!' },
    { id: 'repeatedPermutation', label: 'Permutação com repetição', short: 'Perm. repetida', formula: 'n! / (a! · b! · ...)' },
    { id: 'circularPermutation', label: 'Permutação circular', short: 'Circular', formula: 'Pc(n) = (n − 1)!' },
    { id: 'arrangement', label: 'Arranjo simples', short: 'Arranjo', formula: 'A(n,p) = n! / (n − p)!' },
    { id: 'repeatedArrangement', label: 'Arranjo com repetição', short: 'Arr. repetido', formula: 'AR(n,p) = nᵖ' },
    { id: 'combination', label: 'Combinação simples', short: 'Combinação', formula: 'C(n,p) = n! / [p! · (n − p)!]' },
    { id: 'repeatedCombination', label: 'Combinação com repetição', short: 'Comb. repetida', formula: 'CR(n,p) = C(n + p − 1,p)' }
  ];

  const TOPICS = [
    { id: 'pfc', label: 'Princípio Fundamental da Contagem', short: 'PFC', icon: '✳', color: 'cyan', description: 'Etapas sucessivas, opções e casos.' },
    { id: 'factorial', label: 'Fatorial e permutação simples', short: 'Fatorial', icon: '!', color: 'violet', description: 'Organizar todos os elementos distintos.' },
    { id: 'repeatedPermutation', label: 'Permutação com repetição', short: 'Repetição', icon: '↻', color: 'orange', description: 'Anagramas e elementos indistinguíveis.' },
    { id: 'circularPermutation', label: 'Permutação circular', short: 'Circular', icon: '◉', color: 'pink', description: 'Pessoas ao redor de uma mesa.' },
    { id: 'arrangement', label: 'Arranjos', short: 'Arranjo', icon: '↗', color: 'blue', description: 'Escolher parte dos elementos e ordenar.' },
    { id: 'repeatedArrangement', label: 'Arranjo com repetição', short: 'Arr. repetido', icon: '⟳', color: 'green', description: 'Senhas e códigos com repetição livre.' },
    { id: 'combination', label: 'Combinações', short: 'Combinação', icon: '◇', color: 'yellow', description: 'Selecionar grupos sem considerar a ordem.' },
    { id: 'repeatedCombination', label: 'Combinação com repetição', short: 'Comb. repetida', icon: '◈', color: 'red', description: 'Escolher tipos com possibilidade de repetir.' }
  ];

  const FACTORIAL_LIMIT = 5000;

  function toInteger(value, name) {
    const n = Number(value);
    if (!Number.isSafeInteger(n)) throw new RangeError(`${name || 'O valor'} deve ser um número inteiro válido.`);
    return n;
  }

  function validateN(n, name = 'n') {
    n = toInteger(n, name);
    if (n < 0) throw new RangeError(`${name} não pode ser negativo.`);
    if (n > FACTORIAL_LIMIT) throw new RangeError(`${name} é muito grande para este cálculo.`);
    return n;
  }

  function factorial(value) {
    const n = validateN(value);
    let result = 1n;
    for (let i = 2; i <= n; i++) result *= BigInt(i);
    return result;
  }

  function permutation(n) {
    return factorial(n);
  }

  function arrangement(n, p) {
    n = validateN(n);
    p = validateN(p, 'p');
    if (p > n) throw new RangeError('No arranjo simples, p não pode ser maior que n.');
    let result = 1n;
    for (let i = 0; i < p; i++) result *= BigInt(n - i);
    return result;
  }

  function combination(n, p) {
    n = validateN(n);
    p = validateN(p, 'p');
    if (p > n) throw new RangeError('Na combinação simples, p não pode ser maior que n.');
    const k = Math.min(p, n - p);
    let result = 1n;
    for (let i = 1; i <= k; i++) {
      result = (result * BigInt(n - k + i)) / BigInt(i);
    }
    return result;
  }

  function repeatedPermutation(frequencies) {
    if (!Array.isArray(frequencies) || frequencies.length === 0) throw new TypeError('Informe as quantidades de cada elemento repetido.');
    const values = frequencies.map((v, i) => validateN(v, `repetição ${i + 1}`));
    const total = values.reduce((sum, v) => sum + v, 0);
    if (total > FACTORIAL_LIMIT) throw new RangeError('A quantidade total de elementos é muito grande.');
    let denominator = 1n;
    for (const count of values) denominator *= factorial(count);
    return factorial(total) / denominator;
  }

  function circularPermutation(n) {
    n = validateN(n);
    if (n < 1) throw new RangeError('Uma disposição circular precisa de pelo menos uma pessoa ou elemento.');
    return factorial(n - 1);
  }

  function repeatedArrangement(n, p) {
    n = validateN(n);
    p = validateN(p, 'p');
    if (n < 1 && p > 0) throw new RangeError('É necessário haver pelo menos uma opção em cada posição.');
    return BigInt(n) ** BigInt(p);
  }

  function repeatedCombination(n, p) {
    n = validateN(n);
    p = validateN(p, 'p');
    if (n < 1) throw new RangeError('É necessário haver pelo menos um tipo disponível.');
    return combination(n + p - 1, p);
  }

  function productCounts(values) {
    if (!Array.isArray(values) || values.length === 0) throw new TypeError('Informe pelo menos uma etapa.');
    return values.reduce((result, value, index) => {
      const n = validateN(value, `etapa ${index + 1}`);
      return result * BigInt(n);
    }, 1n);
  }

  function evaluateIntegerExpression(input) {
    if (typeof input !== 'string' || !input.trim()) throw new Error('Digite uma resposta antes de conferir.');
    let source = input.trim().replace(/\s+/g, '');
    if (source.length > 240) throw new Error('A expressão está muito longa.');
    if (source.includes(',')) throw new Error('Use números inteiros. Para separar milhares, use ponto, por exemplo: 1.200.');
    const numericParts = source.match(/\d[\d.]*/g) || [];
    if (numericParts.some(part => part.includes('.') && !/^\d{1,3}(?:\.\d{3})+$/.test(part))) throw new Error('Use números inteiros. Para separar milhares, use ponto, por exemplo: 1.200.');
    source = source.replace(/\./g, '');
    source = source.replace(/×/g, '*').replace(/·/g, '*').replace(/÷/g, '/');
    const rawTokens = source.match(/\d+|[()+\-*/^!]/g) || [];
    if (rawTokens.join('') !== source) throw new Error('Use apenas números inteiros e as operações +, −, ×, ÷, ^, ! e parênteses.');
    if (rawTokens.some(token => /^\d+$/.test(token) && token.length > 100)) throw new Error('O número informado é grande demais.');
    let index = 0;
    const peek = () => rawTokens[index];
    const take = () => rawTokens[index++];
    const ensure = (condition, message) => { if (!condition) throw new Error(message); };

    function primary() {
      const token = take();
      ensure(token !== undefined, 'A expressão está incompleta.');
      if (token === '(') {
        const value = expression();
        ensure(take() === ')', 'Faltou fechar um parêntese.');
        return value;
      }
      ensure(/^\d+$/.test(token), 'Era esperado um número ou parêntese.');
      return BigInt(token);
    }

    function postfix() {
      let value = primary();
      while (peek() === '!') {
        take();
        ensure(value >= 0n && value <= BigInt(FACTORIAL_LIMIT), 'O fatorial exige um inteiro entre 0 e 5.000.');
        let result = 1n;
        for (let i = 2n; i <= value; i++) result *= i;
        value = result;
      }
      return value;
    }

    function power() {
      const base = postfix();
      if (peek() !== '^') return base;
      take();
      const exponent = unary();
      ensure(exponent >= 0n && exponent <= 10000n, 'O expoente deve ser um inteiro entre 0 e 10.000.');
      return base ** exponent;
    }

    function unary() {
      if (peek() === '+') { take(); return unary(); }
      if (peek() === '-') { take(); return -unary(); }
      return power();
    }

    function term() {
      let value = unary();
      while (peek() === '*' || peek() === '/') {
        const op = take();
        const next = unary();
        if (op === '*') value *= next;
        else {
          ensure(next !== 0n, 'Não é possível dividir por zero.');
          ensure(value % next === 0n, 'A divisão precisa ter resultado inteiro.');
          value /= next;
        }
      }
      return value;
    }

    function expression() {
      let value = term();
      while (peek() === '+' || peek() === '-') {
        const op = take();
        const next = term();
        value = op === '+' ? value + next : value - next;
      }
      return value;
    }

    const result = expression();
    ensure(index === rawTokens.length, 'Há símbolos sobrando ou uma operação não reconhecida.');
    return result;
  }

  function normalizeAnswer(input) {
    return evaluateIntegerExpression(input);
  }

  function formatBigInt(value) {
    return BigInt(value).toLocaleString('pt-BR');
  }

  function methodById(id) {
    return METHODS.find(method => method.id === id) || METHODS[0];
  }

  function diagnose(question, methodId, answerValue, rawInput) {
    if (methodId !== question.method) {
      const right = methodById(question.method).label;
      const selected = methodById(methodId).label;
      return {
        type: 'method',
        title: 'O primeiro passo foi escolher a estratégia.',
        message: `Você marcou ${selected}. Neste enunciado, o caminho adequado é ${right}. ${question.why}`
      };
    }
    if (answerValue === null || answerValue === undefined) {
      return { type: 'empty', title: 'Faltou informar o resultado.', message: 'A estratégia está selecionada. Agora complete o cálculo e confira se cada etapa respeita as condições do enunciado.' };
    }
    const exact = BigInt(answerValue);
    if (exact === BigInt(question.answer)) return null;
    const known = (question.diagnostics || []).find(item => BigInt(item.value) === exact);
    if (known) return { type: 'calculation', title: 'A estratégia está certa, mas houve um deslize na conta.', message: known.message };
    if (exact < 0n) return { type: 'domain', title: 'Uma contagem não pode ser negativa.', message: 'Revise a interpretação e a operação. O resultado precisa representar uma quantidade de possibilidades, portanto deve ser um inteiro não negativo.' };
    return { type: 'calculation', title: 'Revise as etapas do cálculo.', message: `Sua resposta foi ${formatBigInt(exact)}, mas a contagem correta é ${formatBigInt(question.answer)}. ${question.checkHint || 'Confira os valores substituídos na fórmula e faça a simplificação com calma.'}` };
  }

  function randomInt(min, max, random) {
    return Math.floor(random() * (max - min + 1)) + min;
  }

  function makeQuestion(topicId, difficulty = 'intermediario', random = Math.random) {
    const level = difficulty === 'avancado' ? 3 : difficulty === 'iniciante' ? 1 : 2;
    const pick = list => list[randomInt(0, list.length - 1, random)];
    const id = `q-${topicId}-${Math.floor(random() * 1e9)}`;
    let q;
    if (topicId === 'pfc') {
      const a = randomInt(level === 1 ? 2 : 3, level === 3 ? 8 : 6, random);
      const b = randomInt(2, level === 3 ? 7 : 5, random);
      const c = randomInt(2, level === 3 ? 6 : 4, random);
      const variant = randomInt(0, level === 3 ? 2 : 1, random);
      if (variant === 0) {
        q = {
          topic: topicId, method: 'pfc', title: 'Monte as etapas',
          statement: `Uma loja oferece ${a} modelos de camiseta e ${b} modelos de calça. Cada camiseta pode ser combinada com qualquer calça. Quantos conjuntos diferentes podem ser montados?`,
          answer: String(a * b), formula: `${a} × ${b}`, expression: `${a}*${b}`, why: 'A escolha da camiseta e a escolha da calça são etapas sucessivas. Para cada uma das camisetas existem b escolhas de calça, então multiplicamos as opções.',
          steps: [`Camiseta: ${a} opções.`, `Calça: ${b} opções para cada camiseta.`, `Total: ${a} × ${b} = ${a * b} conjuntos.`],
          hints: ['Separe o problema em etapas: primeiro a camiseta, depois a calça.', 'As duas escolhas acontecem juntas em cada conjunto. Multiplique as quantidades de opções.'],
          diagnostics: [{ value: String(a + b), message: 'Você provavelmente somou as opções. Soma é usada para casos alternativos; aqui é preciso combinar uma camiseta E uma calça, então as etapas são multiplicadas.' }],
          checkHint: 'Confira se você escolheu um item de cada categoria, não apenas um dos dois.'
        };
      } else if (variant === 1) {
        q = {
          topic: topicId, method: 'pfc', title: 'Atenção às etapas',
          statement: `Um código tem 3 caracteres. O primeiro deve ser uma letra entre ${a} opções disponíveis; os outros dois são algarismos de 0 a ${b - 1}, com repetição permitida. Quantos códigos existem?`,
          answer: String(a * b * b), formula: `${a} × ${b} × ${b}`, expression: `${a}*${b}*${b}`, why: 'Há três posições sucessivas. A primeira tem a opções e cada uma das duas posições numéricas tem b opções, pois a repetição é permitida.',
          steps: [`1ª posição: ${a} letras.`, `2ª posição: ${b} algarismos.`, `3ª posição: ${b} algarismos, com repetição.`, `Total: ${a} × ${b} × ${b} = ${a * b * b}.`],
          hints: ['Conte quantas opções existem em cada posição.', 'Como a repetição é permitida, a quantidade de algarismos disponíveis não diminui na última posição.'],
          diagnostics: [{ value: String(a * b * (b - 1)), message: 'Você diminuiu a quantidade de opções na última posição. Isso seria necessário se a repetição fosse proibida, mas o enunciado permite repetir.' }],
          checkHint: 'A quantidade de opções de cada posição permanece igual quando a repetição é livre.'
        };
      } else {
        q = {
          topic: topicId, method: 'pfc', title: 'Casos alternativos e etapas',
          statement: `Para chegar a um evento, uma pessoa pode escolher o trajeto A (${a} opções de ida e ${b} de volta) ou o trajeto B (${c} opções de ida e ${b} de volta). Os trajetos A e B são alternativas. Quantos percursos completos existem?`,
          answer: String(a * b + c * b), formula: `(${a} × ${b}) + (${c} × ${b})`, expression: `${a}*${b}+${c}*${b}`, why: 'Dentro de cada trajeto, ida e volta são etapas sucessivas e são multiplicadas. Como escolher A ou B são casos alternativos, somamos os resultados dos dois casos.',
          steps: [`Trajeto A: ${a} × ${b} = ${a * b}.`, `Trajeto B: ${c} × ${b} = ${c * b}.`, `Casos alternativos: ${a * b} + ${c * b} = ${a * b + c * b}.`],
          hints: ['Primeiro conte os percursos completos de cada trajeto.', 'Multiplique as etapas dentro de cada caso e some os casos alternativos.'],
          diagnostics: [{ value: String(a * b + c), message: 'Você contou o caso A completo, mas somou apenas as opções de ida do caso B. Em cada trajeto, ida e volta são etapas sucessivas; multiplique as duas antes de somar os casos.' }],
          checkHint: 'Não confunda etapas que acontecem juntas com caminhos alternativos.'
        };
      }
    } else if (topicId === 'factorial') {
      const n = randomInt(level === 1 ? 3 : 4, level === 3 ? 9 : 7, random);
      const variant = randomInt(0, 1, random);
      if (variant === 0) {
        q = {
          topic: topicId, method: 'factorial', title: 'Calcule o fatorial',
          statement: `Calcule ${n}!. Lembre-se: o fatorial é o produto dos inteiros positivos de ${n} até 1.`,
          answer: String(factorial(n)), formula: `${Array.from({ length: n }, (_, i) => n - i).join(' × ')}`, expression: `${n}!`,
          why: 'O símbolo ! indica que devemos multiplicar todos os inteiros positivos até chegar a 1. Não é uma operação de soma.',
          steps: [`${n}! = ${Array.from({ length: n }, (_, i) => n - i).join(' × ')}`, `Resultado: ${formatBigInt(factorial(n))}.`],
          hints: ['Comece pelo número indicado e vá diminuindo de um em um.', 'Multiplique todos os fatores até chegar a 1.'],
          diagnostics: [{ value: String(n * (n - 1)), message: 'Você multiplicou apenas os dois primeiros fatores. No fatorial, é necessário continuar até chegar ao 1.' }],
          checkHint: 'Confira se nenhum fator positivo até 1 ficou de fora.'
        };
      } else {
        const m = n - 2;
        q = {
          topic: topicId, method: 'factorial', title: 'Simplifique antes de calcular',
          statement: `Simplifique a expressão ${n}! / ${m}!.`,
          answer: String(n * (n - 1)), formula: `(${n} × ${n - 1} × ... × 1) / (${m} × ... × 1)`, expression: `${n}!/${m}!`,
          why: 'O fatorial menor aparece inteiro no numerador e no denominador. Podemos cancelar os fatores comuns e multiplicar só os que sobraram.',
          steps: [`Escreva ${n}! = ${n} × ${n - 1} × ${m}!.`, `Cancele o fator ${m}! que aparece em cima e embaixo.`, `Sobra ${n} × ${n - 1} = ${n * (n - 1)}.`],
          hints: ['Não desenvolva os dois fatoriais até o fim.', 'Separe os dois fatores que aparecem antes de (n − 2)! e cancele o restante.'],
          diagnostics: [{ value: String(n), message: 'Você manteve apenas o primeiro fator. Ao simplificar, sobram dois fatores no numerador: n e n − 1.' }],
          checkHint: 'O denominador cancela a parte comum, mas ainda sobram dois fatores no numerador.'
        };
      }
    } else if (topicId === 'repeatedPermutation') {
      const words = [
        { word: 'ARARA', counts: [3, 2], description: 'A aparece 3 vezes e R aparece 2 vezes' },
        { word: 'BANANA', counts: [3, 2, 1], description: 'A aparece 3 vezes, N aparece 2 vezes e B aparece 1 vez' },
        { word: 'ABACAXI', counts: [3, 1, 1, 1, 1], description: 'A aparece 3 vezes; B, C, X e I aparecem 1 vez cada' },
        { word: 'MASSA', counts: [2, 2, 1], description: 'A aparece 2 vezes, S aparece 2 vezes e M aparece 1 vez' }
      ];
      const item = pick(words);
      const n = item.counts.reduce((a, b) => a + b, 0);
      const answer = repeatedPermutation(item.counts);
      const denom = item.counts.map(v => `${v}!`).join(' × ');
      q = {
        topic: topicId, method: 'repeatedPermutation', title: 'Anagramas sem duplicar',
        statement: `Quantos anagramas distintos podem ser formados com as letras da palavra ${item.word}? Considere que ${item.description.toLowerCase()}.`,
        answer: String(answer), formula: `${n}! / (${denom})`, expression: `${n}!/(${item.counts.map(v => `${v}!`).join('*')})`,
        why: 'Se todas as letras fossem diferentes, teríamos n! organizações. Mas trocar letras iguais entre si não cria um anagrama novo, então dividimos pelos fatoriais das repetições.',
        steps: [`A palavra tem ${n} letras ao todo.`, `As multiplicidades são ${item.counts.join(', ')}.`, `Aplicamos ${n}! / (${denom}).`, `Resultado: ${formatBigInt(answer)} anagramas distintos.`],
        hints: ['Conte quantas vezes cada letra aparece.', 'Divida o fatorial do total pelo fatorial de cada quantidade repetida.'],
        diagnostics: [{ value: String(factorial(n)), message: 'Esse resultado conta como diferentes as trocas entre letras iguais. Como essas trocas não mudam o anagrama, é preciso dividir pelos fatoriais das repetições.' }],
        checkHint: 'Confira se você dividiu pelas repetições de todas as letras que aparecem mais de uma vez.'
      };
    } else if (topicId === 'circularPermutation') {
      const n = randomInt(level === 1 ? 3 : 4, level === 3 ? 9 : 7, random);
      const answer = circularPermutation(n);
      q = {
        topic: topicId, method: 'circularPermutation', title: 'Organização em círculo',
        statement: `${n} amigos vão se sentar ao redor de uma mesa redonda. Quantas organizações diferentes existem, considerando iguais as disposições que diferem apenas por rotação?`,
        answer: String(answer), formula: `(${n} − 1)!`, expression: `(${n}-1)!`,
        why: 'Em um círculo, não existe uma primeira cadeira fixa. Se todos girarem uma posição, a disposição continua igual. Fixamos uma pessoa e organizamos as outras n − 1. Reflexões (espelhamentos) só serão consideradas iguais se o enunciado disser isso.',
        steps: [`Fixe uma das ${n} pessoas em uma posição de referência.`, `Restam ${n - 1} pessoas para ordenar.`, `Pc(${n}) = (${n} − 1)! = ${formatBigInt(answer)}.`],
        hints: ['Pense por que girar a mesa não cria uma organização nova.', 'Fixe uma pessoa e calcule o fatorial das que restaram.'],
        diagnostics: [{ value: String(factorial(n)), message: 'Você usou n!, como se houvesse uma fila. Em uma mesa redonda, rotações representam a mesma disposição; por isso fixamos uma pessoa e usamos (n − 1)!.' }],
        checkHint: 'A fórmula circular usa uma pessoa fixa como referência; não confunda rotação com espelhamento.'
      };
    } else if (topicId === 'arrangement') {
      const n = randomInt(level === 1 ? 4 : 5, level === 3 ? 9 : 7, random);
      const p = randomInt(2, Math.min(n - 1, 4), random);
      const answer = arrangement(n, p);
      const combinationWrong = combination(n, p);
      q = {
        topic: topicId, method: 'arrangement', title: 'A ordem muda o resultado?',
        statement: `Em uma competição com ${n} participantes, serão premiados 1º, 2º e ... até o ${p}º lugar. De quantas maneiras diferentes o resultado pode ser formado?`,
        answer: String(answer), formula: `A(${n},${p}) = ${n}! / (${n} − ${p})!`, expression: `${n}!/(${n}-${p})!`,
        why: 'A classificação tem posições diferentes: trocar duas pessoas de lugar muda o resultado. Só p dos n participantes serão usados, e ninguém pode ocupar duas posições.',
        steps: [`1ª posição: ${n} possibilidades.`, `2ª posição: ${n - 1} possibilidades.`, `As opções continuam diminuindo até a posição ${p}: ${n - p + 1} possibilidades.`, `A(${n},${p}) = ${n} × ${n - 1} × ... × ${n - p + 1} = ${formatBigInt(answer)}.`],
        hints: ['Primeiro, pergunte se o 1º lugar e o 2º lugar são resultados diferentes.', 'Como não há repetição e só parte dos participantes será escolhida, use arranjo simples.'],
        diagnostics: [{ value: String(combinationWrong), message: 'Você provavelmente usou combinação. Mas 1º e 2º lugares são posições diferentes: trocar os participantes de posição muda o resultado. A ordem importa, então use arranjo.' }],
        checkHint: 'Lembre-se de que o pódio não é apenas um grupo: cada colocação tem significado.'
      };
    } else if (topicId === 'repeatedArrangement') {
      const n = level === 1 ? 4 : randomInt(5, 10, random);
      const p = randomInt(2, level === 3 ? 6 : 4, random);
      const answer = repeatedArrangement(n, p);
      q = {
        topic: topicId, method: 'repeatedArrangement', title: 'Código com repetição livre',
        statement: `Um código possui ${p} posições. Cada posição pode receber qualquer um dos ${n} símbolos disponíveis, e a repetição é permitida. Quantos códigos diferentes podem ser criados?`,
        answer: String(answer), formula: `${n}^${p}`, expression: `${n}^${p}`,
        why: 'A ordem das posições importa e a mesma opção pode aparecer novamente. Como cada posição mantém as mesmas n opções, multiplicamos n por si mesmo p vezes.',
        steps: [`1ª posição: ${n} opções.`, `Cada uma das ${p} posições continua com ${n} opções.`, `Total: ${n} × ${n} × ... (${p} fatores) = ${n}^${p} = ${formatBigInt(answer)}.`],
        hints: ['Observe se a quantidade de opções diminui de uma posição para a outra.', 'Como a repetição é livre, use n elevado ao número de posições.'],
        diagnostics: [{ value: String(arrangement(n, Math.min(n, p))), message: 'Você parece ter usado arranjo simples, que diminui as opções após cada escolha. Aqui a repetição é permitida: todas as posições continuam com n opções.' }],
        checkHint: 'A base é a quantidade de símbolos disponíveis; o expoente é o número de posições.'
      };
    } else if (topicId === 'combination') {
      const n = randomInt(level === 1 ? 5 : 6, level === 3 ? 12 : 9, random);
      const p = randomInt(2, Math.min(n - 1, level === 3 ? 6 : 4), random);
      const answer = combination(n, p);
      q = {
        topic: topicId, method: 'combination', title: 'Forme uma equipe',
        statement: `Uma turma tem ${n} estudantes e precisa escolher ${p} para formar uma comissão. Todos terão a mesma função. Quantas comissões diferentes podem ser formadas?`,
        answer: String(answer), formula: `C(${n},${p}) = ${n}! / (${p}! · (${n} − ${p})!)`, expression: `${n}!/(${p}!*(${n}-${p})!)`,
        why: 'A comissão é um grupo sem cargos diferentes. Escolher Ana, Bruno e Caio representa a mesma equipe que escolher Caio, Ana e Bruno. Por isso a ordem não importa.',
        steps: [`Temos n = ${n} estudantes e queremos p = ${p}.`, `A ordem não cria uma comissão diferente.`, `C(${n},${p}) = ${n}! / (${p}! · ${n - p}!).`, `Resultado: ${formatBigInt(answer)} comissões.`],
        hints: ['Pergunte se trocar a ordem dos nomes muda quem está na comissão.', 'Como todos têm a mesma função, escolha sem ordenar: combinação simples.'],
        diagnostics: [{ value: String(arrangement(n, p)), message: 'Você provavelmente usou arranjo. Isso conta cada grupo várias vezes, uma para cada ordem. Como a comissão não tem cargos, divida pelas ordens usando combinação.' }],
        checkHint: 'O grupo com os mesmos integrantes é igual, mesmo que os nomes sejam escritos em outra ordem.'
      };
    } else if (topicId === 'repeatedCombination') {
      const n = randomInt(level === 1 ? 3 : 3, level === 3 ? 7 : 5, random);
      const p = randomInt(2, level === 3 ? 7 : 5, random);
      const answer = repeatedCombination(n, p);
      q = {
        topic: topicId, method: 'repeatedCombination', title: 'Escolhas com tipos repetidos',
        statement: `Uma sorveteria oferece ${n} sabores. Uma pessoa vai escolher ${p} bolas, podendo repetir sabores. A ordem das bolas não importa. Quantas escolhas diferentes existem?`,
        answer: String(answer), formula: `CR(${n},${p}) = C(${n} + ${p} − 1, ${p}) = C(${n + p - 1},${p})`, expression: `${n + p - 1}!/(${p}!*(${n - 1})!)`,
        why: 'Temos n tipos disponíveis e p escolhas. A repetição é permitida, mas a ordem não importa. Por isso usamos combinação com repetição, não arranjo com repetição.',
        steps: [`Tipos disponíveis: n = ${n}.`, `Quantidade de escolhas: p = ${p}.`, `Transforme em combinação simples: C(${n + p - 1},${p}).`, `Resultado: ${formatBigInt(answer)} escolhas.`],
        hints: ['A mesma pessoa pode escolher o mesmo sabor mais de uma vez?', 'A ordem das bolas muda a escolha? Se não, e a repetição é permitida, use combinação com repetição.'],
        diagnostics: [{ value: String(repeatedArrangement(n, p)), message: 'Você usou arranjo com repetição, que considera a ordem das posições. Neste caso, duas escolhas com as mesmas quantidades de sabores representam a mesma seleção, independentemente da ordem.' }],
        checkHint: 'A fórmula correta transforma n tipos e p escolhas em C(n + p − 1, p).'
      };
    } else {
      throw new Error('Assunto desconhecido.');
    }

    q.id = id;
    q.topicLabel = TOPICS.find(topic => topic.id === topicId)?.short || topicId;
    q.difficulty = difficulty;
    q.answer = String(q.answer);
    q.kind = random() < (level === 1 ? 0.35 : 0.5) ? 'choice' : 'numeric';
    const methodRoll = random();
    q.askMethodOnly = methodRoll < 0.16;
    q.askExpression = q.kind === 'numeric' && !q.askMethodOnly && random() < 0.22;
    q.hints = [
      `Interpretação: ${q.hints[0]}`,
      `Método: ${q.hints[1]}`,
      `Cálculo: ${q.checkHint || 'Substitua os valores na expressão, simplifique com cuidado e confira se cada fator representa uma escolha possível.'}`
    ];
    q.choices = buildChoices(q, random);
    return q;
  }

  function buildChoices(question, random = Math.random) {
    const answer = BigInt(question.answer);
    const values = new Set([answer.toString()]);
    for (const item of question.diagnostics || []) values.add(String(item.value));
    const offsets = [1n, 2n, 3n, 5n, 10n, 12n, 20n, 24n];
    let cursor = 0;
    while (values.size < 4 && cursor < offsets.length) {
      const offset = offsets[cursor++];
      values.add((answer + offset).toString());
      if (values.size < 4 && answer > offset) values.add((answer - offset).toString());
    }
    while (values.size > 4) {
      const list = [...values];
      const removable = list.find(value => value !== answer.toString() && !(question.diagnostics || []).some(item => String(item.value) === value));
      if (!removable) break;
      values.delete(removable);
    }
    return [...values].sort((a, b) => (BigInt(a) < BigInt(b) ? -1 : BigInt(a) > BigInt(b) ? 1 : 0)).map(String).sort(() => random() - 0.5);
  }

  function getLesson(topicId) {
    const lessons = {
      pfc: { title: 'Princípio Fundamental da Contagem', intro: 'Quando uma escolha acontece depois da outra, cada opção de uma etapa pode se combinar com as opções da próxima.', example: '3 camisetas e 2 calças formam 3 × 2 = 6 conjuntos.', formula: 'Multiplique as opções das etapas sucessivas. Se houver caminhos alternativos, conte cada caso e depois some.', questions: ['As escolhas acontecem juntas no mesmo resultado?', 'A próxima etapa depende da escolha anterior?', 'Existe repetição permitida?'] },
      factorial: { title: 'Fatorial e permutação simples', intro: 'O fatorial reúne a multiplicação de um número natural por todos os positivos menores até 1. A permutação organiza todos os elementos distintos.', example: '4! = 4 × 3 × 2 × 1 = 24.', formula: 'P(n) = n!; lembre-se de que 0! = 1 e 1! = 1.', questions: ['Todos os elementos serão usados?', 'Trocar posições cria uma organização diferente?', 'Todos os elementos são distintos?'] },
      repeatedPermutation: { title: 'Permutação com repetição', intro: 'Em anagramas, trocar duas letras iguais de posição não cria uma palavra nova. Precisamos retirar essas contagens duplicadas.', example: 'A palavra ARARA tem 5 letras, com 3 A e 2 R: 5! / (3! × 2!) = 10.', formula: 'P(n; a,b,...) = n! / (a! × b! × ...).', questions: ['Quantos elementos existem no total?', 'Quais elementos se repetem?', 'A soma das multiplicidades é igual a n?'] },
      circularPermutation: { title: 'Permutação circular', intro: 'Em uma roda ou mesa redonda, girar todas as pessoas ao mesmo tempo não cria uma nova disposição.', example: '4 pessoas ao redor de uma mesa: (4 − 1)! = 6.', formula: 'Pc(n) = (n − 1)!. Fixar uma pessoa elimina as repetições por rotação.', questions: ['A disposição é em círculo?', 'Rotacionar todos muda a disposição?', 'O enunciado também considera espelhamentos iguais?'] },
      arrangement: { title: 'Arranjo simples', intro: 'Escolhemos apenas parte dos elementos e a ordem importa. Como não há repetição, as opções diminuem a cada posição.', example: 'Pódio entre 5 pessoas: A(5,3) = 5 × 4 × 3 = 60.', formula: 'A(n,p) = n! / (n − p)!.', questions: ['Todos os elementos serão usados?', 'A ordem muda o resultado?', 'A repetição é proibida?'] },
      repeatedArrangement: { title: 'Arranjo com repetição', intro: 'Usamos quando a ordem das posições importa e cada posição pode receber novamente qualquer uma das opções.', example: 'Código de 3 dígitos, com 10 opções por posição: 10³ = 1.000.', formula: 'AR(n,p) = nᵖ.', questions: ['As posições têm a mesma quantidade de opções?', 'A repetição é livre?', 'A ordem dos símbolos importa?'] },
      combination: { title: 'Combinação simples', intro: 'Selecionamos um grupo, mas a ordem em que os integrantes são citados não cria outro grupo.', example: 'Escolher 2 pessoas entre 4: C(4,2) = 6.', formula: 'C(n,p) = n! / [p! × (n − p)!].', questions: ['A ordem importa?', 'Todos terão a mesma função?', 'O grupo continua igual quando os nomes trocam de posição?'] },
      repeatedCombination: { title: 'Combinação com repetição', intro: 'Escolhemos p itens entre n tipos, podendo repetir, mas sem considerar a ordem da seleção.', example: '3 bolas entre 4 sabores: CR(4,3) = C(6,3) = 20.', formula: 'CR(n,p) = C(n + p − 1,p).', questions: ['A repetição é permitida?', 'A ordem não importa?', 'n representa tipos e p representa escolhas?'] }
    };
    return lessons[topicId] || lessons.pfc;
  }

  const api = {
    METHODS, TOPICS, factorial, permutation, arrangement, combination,
    repeatedPermutation, circularPermutation, repeatedArrangement,
    repeatedCombination, productCounts, evaluateIntegerExpression,
    normalizeAnswer, formatBigInt, methodById, diagnose,
    makeQuestion, getLesson
  };

  root.CombinaEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
