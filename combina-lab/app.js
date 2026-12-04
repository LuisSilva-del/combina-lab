(() => {
  'use strict';
  const E = window.CombinaEngine;
  const app = document.getElementById('app');
  const STORAGE_KEY = 'combina-lab-progress-v1';
  const MODE_NAMES = {
    practice: 'Prática guiada', challenge: 'Desafio', exam: 'Modo prova',
    review: 'Revisão inteligente', mixed: 'Modo misto', duel: 'Duelo local'
  };
  const DEFAULT_STATE = {
    version: 1,
    profile: { name: '' },
    settings: { sound: false, volume: 35, reduceMotion: false },
    stats: { games: 0, answered: 0, correct: 0, wrong: 0, score: 0, bestStreak: 0, topicMistakes: {}, topicCorrect: {} },
    achievements: [], history: [], activeGame: null, lastResult: null
  };

  function safeLoad() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_STATE), ...parsed,
        profile: { ...DEFAULT_STATE.profile, ...(parsed.profile || {}) },
        settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
        stats: { ...DEFAULT_STATE.stats, ...(parsed.stats || {}) }
      };
    } catch (error) {
      console.warn('Não foi possível recuperar os dados locais.', error);
      return structuredClone(DEFAULT_STATE);
    }
  }

  let state = safeLoad();
  let screen = state.profile.name ? 'home' : 'welcome';
  let selectedMode = 'practice';
  let selectedTopic = 'pfc';
  let selectedDifficulty = 'iniciante';
  let questionCount = 8;
  let timed = false;
  let lessonTopic = 'pfc';
  let modal = null;
  let toastTimer = null;
  let gameTimer = null;
  let transientError = '';
  let audioContext = null;

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.warn('O armazenamento local não está disponível.', error);
      showToast('Não foi possível salvar neste navegador.');
    }
  }

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }

  function getTopic(id) { return E.TOPICS.find(topic => topic.id === id) || E.TOPICS[0]; }
  function getModeDescription(mode) {
    return ({
      practice: 'Escolha um assunto, ajuste o nível e pratique sem pressão.',
      challenge: 'Uma sequência dinâmica de questões para testar seu raciocínio.',
      exam: 'Simulado com tempo, quantidade definida e resultado ao final.',
      review: 'Dê prioridade aos conteúdos em que você mais errou.',
      mixed: 'Misture os oito assuntos e treine a interpretação dos enunciados.',
      duel: 'Dois colegas, um dispositivo e uma disputa por pontos — cada um joga na sua vez.'
    })[mode] || '';
  }

  function showToast(message) {
    const old = document.querySelector('.toast');
    if (old) old.remove();
    const node = document.createElement('div');
    node.className = 'toast';
    node.textContent = message;
    document.body.appendChild(node);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.remove(), 2600);
  }

  function playTone(type = 'click') {
    if (!state.settings.sound) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audioContext ||= new Audio();
      if (audioContext.state === 'suspended') audioContext.resume();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const now = audioContext.currentTime;
      const volume = Math.max(0.01, Number(state.settings.volume || 0) / 100 * 0.035);
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(type === 'correct' ? 660 : type === 'wrong' ? 210 : 430, now);
      if (type === 'correct') oscillator.frequency.exponentialRampToValueAtTime(880, now + .12);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(.001, now + (type === 'click' ? .045 : .2));
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.start(now); oscillator.stop(now + .21);
    } catch (error) { /* Áudio é opcional; falhas não interrompem a partida. */ }
  }

  function setScreen(next) {
    screen = next;
    transientError = '';
    render();
    window.scrollTo({ top: 0, behavior: state.settings.reduceMotion ? 'auto' : 'smooth' });
  }

  function header(active = '') {
    const initial = (state.profile.name || 'E').trim().charAt(0).toUpperCase();
    return `
      <header class="topbar">
        <a class="brand" href="#inicio" data-action="home" aria-label="Combina Lab, início">
          <span class="brand-mark">C</span>
          <span><span class="brand-name">COMBINA LAB</span><span class="brand-sub">Laboratório de possibilidades</span></span>
        </a>
        <nav class="nav" aria-label="Navegação principal">
          <button class="nav-btn ${active === 'home' ? 'active' : ''}" data-action="home">Início</button>
          <button class="nav-btn ${active === 'tutorial' ? 'active' : ''}" data-action="tutorial">Aprender</button>
          <button class="nav-btn ${active === 'formulas' ? 'active' : ''}" data-action="formulas">Fórmulas</button>
          <button class="nav-btn ${active === 'stats' ? 'active' : ''}" data-action="stats">Meu progresso</button>
        </nav>
        <div class="topbar-right">
          <span class="profile-chip"><span class="avatar">${esc(initial)}</span><span>${esc(state.profile.name || 'Estudante')}</span></span>
          <button class="icon-btn" data-action="settings" aria-label="Configurações" title="Configurações">⚙</button>
        </div>
      </header>`;
  }

  function footer() {
    return `<footer class="footer-note"><span>COMBINA LAB · Aprenda o raciocínio, não apenas a fórmula.</span><span>MATEMÁTICA EXATA · OFFLINE-FIRST</span></footer>`;
  }

  function welcomeView() {
    return `<main>
      <section class="hero-card" style="min-height:510px">
        <div class="hero-orbit" aria-hidden="true"><span class="orbit-dot"></span><span class="orbit-core">∑</span></div>
        <div class="hero-copy">
          <span class="eyebrow">Seu laboratório de matemática</span>
          <h1>Descubra quantas possibilidades <span class="gradient-text">existem.</span></h1>
          <p class="lead">Aprenda Análise Combinatória resolvendo desafios, entendendo seus erros e descobrindo qual estratégia faz sentido em cada situação.</p>
          <form id="welcomeForm" class="welcome-form">
            <label class="form-label" for="playerName">Como podemos chamar você?</label>
            <div class="answer-row" style="max-width:480px">
              <input class="control" id="playerName" name="playerName" maxlength="22" placeholder="Digite um apelido" autocomplete="nickname" required>
              <button class="btn btn-primary" type="submit">Entrar no laboratório <span>→</span></button>
            </div>
            <p class="hero-footnote">Seu progresso fica salvo somente neste dispositivo. Não pedimos dados pessoais.</p>
          </form>
        </div>
      </section>
      <div class="section-head"><div><span class="eyebrow">O que você vai encontrar</span><h2>Mais que um quiz.</h2></div></div>
      <div class="mode-grid">
        <article class="mode-card"><span class="mode-icon">◎</span><strong>Aprenda com exemplos</strong><p>Entenda por que uma fórmula funciona antes de decorar sua notação.</p></article>
        <article class="mode-card"><span class="mode-icon">⌁</span><strong>Entenda seus erros</strong><p>Descubra se a dificuldade está na interpretação, no método ou na conta.</p></article>
        <article class="mode-card"><span class="mode-icon">↗</span><strong>Avance no seu ritmo</strong><p>Pratique, faça desafios, simule uma prova e acompanhe sua evolução.</p></article>
      </div>
    </main>${footer()}`;
  }

  function homeView() {
    const stats = state.stats;
    const accuracy = stats.answered ? Math.round(stats.correct / stats.answered * 100) : 0;
    const mastery = E.TOPICS.filter(topic => (stats.topicCorrect[topic.id] || 0) >= 3).length;
    const active = state.activeGame;
    return `<main>
      <div class="home-grid">
        <section class="hero-card">
          <div class="hero-orbit" aria-hidden="true"><span class="orbit-dot"></span><span class="orbit-core">∑</span></div>
          <div class="hero-copy">
            <span class="eyebrow">Estação de treinamento · 02</span>
            <h1>Olá, ${esc(state.profile.name)}. <span class="gradient-text">Vamos contar?</span></h1>
            <p class="lead">Toda questão tem uma lógica. Treine seu olhar para identificar quando a ordem importa, quando existe repetição e qual caminho leva à resposta.</p>
            <div class="hero-actions">
              <button class="btn btn-primary" data-action="open-config" data-mode="practice">Começar a jogar <span>→</span></button>
              <button class="btn btn-secondary" data-action="tutorial">Explorar os assuntos</button>
            </div>
            <div class="hero-footnote">8 ASSUNTOS · 6 MODOS DE JOGO · CÁLCULO EXATO</div>
          </div>
        </section>
        <aside class="stats-stack">
          <div class="panel profile-panel">
            <span class="panel-label">Seu aproveitamento</span>
            <div class="profile-score"><strong>${accuracy}%</strong><span>de acerto</span></div>
            <div class="progress-track"><div class="progress-fill" style="width:${accuracy}%"></div></div>
            <div class="profile-meta"><span>${stats.correct} acertos em ${stats.answered} respostas</span><span>${mastery}/8 tópicos</span></div>
          </div>
          <div class="mini-stats">
            <div class="mini-stat"><strong>${stats.score.toLocaleString('pt-BR')}</strong><span>pontos acumulados</span></div>
            <div class="mini-stat"><strong>${stats.games}</strong><span>partidas concluídas</span></div>
            <div class="mini-stat"><strong>${stats.bestStreak}</strong><span>maior sequência</span></div>
            <div class="mini-stat"><strong>${state.achievements.length}</strong><span>conquistas</span></div>
          </div>
        </aside>
      </div>
      ${active ? `<section class="resume-card"><div><strong>Você tem uma partida em andamento.</strong><p>${esc(MODE_NAMES[active.mode] || 'Partida')} · questão ${Math.min(active.index + 1, active.total)} de ${active.total}. Seu progresso foi salvo.</p></div><button class="btn btn-primary" data-action="resume-game">Retomar <span>→</span></button></section>` : ''}
      <div class="section-head"><div><span class="eyebrow">Escolha sua experiência</span><h2>Modos de jogo</h2><p>Treine do seu jeito — sozinho ou com um colega.</p></div><button class="text-link" data-action="formulas">Ver guia de fórmulas ↗</button></div>
      <section class="mode-grid" aria-label="Modos de jogo">
        <button class="mode-card" data-mode="tutorial" data-action="tutorial"><span class="mode-arrow">↗</span><span class="mode-icon">◈</span><strong>Aprender</strong><p>Uma explicação guiada para construir a base de cada assunto.</p></button>
        <button class="mode-card" data-mode="practice" data-action="open-config"><span class="mode-arrow">↗</span><span class="mode-icon">✳</span><strong>Prática</strong><p>Escolha o conteúdo e a dificuldade. Sem cronômetro.</p></button>
        <button class="mode-card" data-mode="challenge" data-action="open-config"><span class="mode-arrow">↗</span><span class="mode-icon">⚡</span><strong>Desafio</strong><p>Dez questões, sequência de acertos e pontuação.</p></button>
        <button class="mode-card" data-mode="exam" data-action="open-config"><span class="mode-arrow">↗</span><span class="mode-icon">◷</span><strong>Modo prova</strong><p>Um simulado cronometrado com resultado final.</p></button>
        <button class="mode-card" data-mode="review" data-action="open-config"><span class="mode-arrow">↗</span><span class="mode-icon">↻</span><strong>Revisão inteligente</strong><p>Mais questões dos assuntos em que você precisa reforçar.</p></button>
        <button class="mode-card" data-mode="mixed" data-action="open-config"><span class="mode-arrow">↗</span><span class="mode-icon">⌘</span><strong>Modo misto</strong><p>Uma mistura equilibrada de todos os métodos de contagem.</p></button>
        <button class="mode-card" data-mode="duel" data-action="open-config"><span class="mode-arrow">↔</span><span class="mode-icon">♟</span><strong>Duelo local</strong><p>Dois colegas se alternam e disputam quem soma mais pontos.</p></button>
      </section>
      <div class="section-head"><div><span class="eyebrow">Mapa de conteúdos</span><h2>O que você vai dominar</h2></div></div>
      <section class="topic-strip">${E.TOPICS.map(topic => `<div class="topic-mini"><span class="topic-glyph">${esc(topic.icon)}</span><span><strong>${esc(topic.short)}</strong><small>${state.stats.topicCorrect[topic.id] || 0} acertos</small></span></div>`).join('')}</section>
    </main>${footer()}`;
  }

  function configView() {
    const mode = selectedMode;
    const modeTitle = MODE_NAMES[mode] || 'Partida';
    const isPractice = mode === 'practice';
    const isDuel = mode === 'duel';
    const total = mode === 'challenge' ? 10 : mode === 'exam' ? 12 : mode === 'duel' ? 6 : questionCount;
    const currentTopic = getTopic(selectedTopic);
    const difficultyLabel = ({ iniciante: 'Iniciante', intermediario: 'Intermediário', avancado: 'Avançado' })[selectedDifficulty];
    const intermediateUnlocked = state.stats.correct >= 5;
    const advancedUnlocked = state.stats.correct >= 15;
    return `<main>
      <div class="page-title-row"><div><button class="back-btn" data-action="home">← Voltar ao início</button><span class="eyebrow">Configurar partida</span><h1>${esc(modeTitle)}</h1><p class="lead">${esc(getModeDescription(mode))}</p></div></div>
      <form id="configForm" class="config-layout">
        <section class="panel config-panel">
          ${isPractice ? `<label class="form-label">1. Escolha o assunto</label><div class="topic-select-grid">${E.TOPICS.map(topic => `<button type="button" class="topic-option ${selectedTopic === topic.id ? 'selected' : ''}" data-action="choose-topic" data-topic="${topic.id}" aria-pressed="${selectedTopic === topic.id}"><span class="topic-glyph">${esc(topic.icon)}</span><span><strong>${esc(topic.short)}</strong><small>${esc(topic.description)}</small></span></button>`).join('')}</div>` : `<div class="notice"><span>✦</span><span>${mode === 'review' ? 'A revisão escolhe assuntos com mais erros no seu histórico. Se ainda não houver erros, ela começa com uma sequência mista.' : mode === 'duel' ? 'Os dois jogadores usam o mesmo dispositivo. A cada questão, o aparelho passa para a próxima pessoa.' : 'Esta modalidade combina conteúdos diferentes para testar sua interpretação.'}</span></div>`}
          <div class="field-row">
            <div class="field"><label class="form-label" for="difficultySelect">${isPractice ? '2. Nível de dificuldade' : 'Nível de dificuldade'}</label><select class="control" id="difficultySelect" name="difficulty"><option value="iniciante" ${selectedDifficulty === 'iniciante' ? 'selected' : ''}>Iniciante</option><option value="intermediario" ${selectedDifficulty === 'intermediario' ? 'selected' : ''} ${intermediateUnlocked ? '' : 'disabled'}>Intermediário ${intermediateUnlocked ? '' : '· 5 acertos'}</option><option value="avancado" ${selectedDifficulty === 'avancado' ? 'selected' : ''} ${advancedUnlocked ? '' : 'disabled'}>Avançado ${advancedUnlocked ? '' : '· 15 acertos'}</option></select></div>
            <div class="field"><label class="form-label" for="questionCount">Quantidade de questões</label><select class="control" id="questionCount" name="questionCount" ${['challenge','exam','duel'].includes(mode) ? 'disabled' : ''}><option value="5" ${questionCount === 5 ? 'selected' : ''}>5 questões</option><option value="8" ${questionCount === 8 ? 'selected' : ''}>8 questões</option><option value="10" ${questionCount === 10 ? 'selected' : ''}>10 questões</option><option value="15" ${questionCount === 15 ? 'selected' : ''}>15 questões</option></select></div>
          </div>
          ${isDuel ? `<div class="field-row"><div class="field"><label class="form-label" for="playerOne">Jogador 1</label><input class="control" id="playerOne" name="playerOne" maxlength="18" placeholder="Jogador 1" value="${esc(state.profile.name || '')}" required></div><div class="field"><label class="form-label" for="playerTwo">Jogador 2</label><input class="control" id="playerTwo" name="playerTwo" maxlength="18" placeholder="Jogador 2" value="" required></div></div>` : ''}
          <div class="toggle-row"><div><strong>${mode === 'exam' ? 'Cronômetro de prova' : 'Ativar cronômetro'}</strong><small>${mode === 'exam' ? '12 minutos para concluir o simulado.' : 'Tempo como desafio opcional. Não altera o critério de acerto.'}</small></div><input class="switch" type="checkbox" id="timedToggle" ${mode === 'exam' || timed ? 'checked' : ''} ${mode === 'exam' ? 'disabled' : ''} aria-label="Ativar cronômetro"></div>
          <div class="notice" style="margin-top:18px"><span>ⓘ</span><span>Você poderá pedir dicas sem perder muitos pontos. A solução completa fica disponível quando precisar, mas respostas feitas depois de revelar a solução não pontuam.</span></div>
        </section>
        <aside class="panel config-summary">
          <div class="summary-art">${mode === 'duel' ? '♟' : mode === 'exam' ? '◷' : mode === 'review' ? '↻' : mode === 'challenge' ? '⚡' : '∑'}</div>
          <span class="panel-label">Resumo da partida</span>
          <h2 style="margin-top:8px">Pronto para começar?</h2>
          <div class="summary-line"><span>Modo</span><strong>${esc(modeTitle)}</strong></div>
          <div class="summary-line"><span>Conteúdo</span><strong>${isPractice ? esc(currentTopic.short) : mode === 'review' ? 'Pontos de atenção' : 'Todos os assuntos'}</strong></div>
          <div class="summary-line"><span>Dificuldade</span><strong>${difficultyLabel}</strong></div>
          <div class="summary-line"><span>Questões</span><strong>${total}</strong></div>
          <div class="summary-line"><span>Tempo</span><strong>${mode === 'exam' ? '12 min' : timed ? 'Livre' : 'Sem limite'}</strong></div>
          <div class="notice" style="margin-top:14px"><span>✦</span><span>Regra de pontos: 100 por acerto sem solução revelada, −5 por dica (máximo −15) e +10 a cada 3 acertos seguidos.</span></div>
          <button type="submit" class="btn btn-primary">Iniciar partida <span>→</span></button>
        </aside>
      </form>
    </main>${footer()}`;
  }

  function tutorialView() {
    const active = getTopic(lessonTopic);
    const lesson = E.getLesson(lessonTopic);
    return `<main>
      <div class="page-title-row"><div><span class="eyebrow">Central de aprendizagem</span><h1>Aprenda a <span class="gradient-text">pensar</span> combinatoriamente.</h1><p class="lead">Antes de escolher uma fórmula, entenda o que está sendo contado. Explore os oito assuntos e depois coloque o raciocínio em prática.</p></div><button class="btn btn-primary" data-action="practice-lesson" data-topic="${lessonTopic}">Praticar este assunto →</button></div>
      <section class="panel config-panel" style="margin-bottom:18px">
        <label class="form-label">Selecione um assunto para estudar</label>
        <div class="topic-select-grid">${E.TOPICS.map(topic => `<button type="button" class="topic-option ${lessonTopic === topic.id ? 'selected' : ''}" data-action="lesson-topic" data-topic="${topic.id}"><span class="topic-glyph">${esc(topic.icon)}</span><span><strong>${esc(topic.short)}</strong><small>${esc(topic.description)}</small></span></button>`).join('')}</div>
      </section>
      <section class="panel config-panel" style="margin-bottom:18px">
        <span class="eyebrow">Aula em foco</span><h2 style="margin-top:12px">${esc(lesson.title)}</h2><p class="lead" style="font-size:13px">${esc(lesson.intro)}</p>
        <div class="lesson-example"><strong>Exemplo:</strong> ${esc(lesson.example)}</div>
        <div class="lesson-formula">${esc(lesson.formula)}</div>
        <div class="section-head" style="margin:24px 0 12px"><div><h3>Perguntas que ajudam a escolher o método</h3><p>Leia o enunciado e pense nestes pontos antes de fazer a conta.</p></div></div>
        <div class="topic-select-grid">${lesson.questions.map((question, index) => `<div class="topic-option" style="cursor:default"><span class="topic-glyph">0${index + 1}</span><span><strong>${esc(question)}</strong></span></div>`).join('')}</div>
      </section>
      <div class="section-head"><div><span class="eyebrow">Trilha completa</span><h2>Os oito métodos</h2><p>Compare os critérios: ordem, quantidade escolhida e repetição.</p></div><button class="text-link" data-action="formulas">Abrir quadro comparativo ↗</button></div>
      <div class="lesson-grid">${E.TOPICS.map(topic => { const item = E.getLesson(topic.id); return `<article class="lesson-card"><span class="lesson-mark">${esc(topic.icon)}</span><h3>${esc(item.title)}</h3><p>${esc(item.intro)}</p><div class="lesson-example">${esc(item.example)}</div><div class="lesson-formula">${esc(item.formula)}</div><div style="margin-top:14px"><button class="btn btn-quiet" data-action="lesson-topic" data-topic="${topic.id}">Estudar este assunto</button></div></article>`; }).join('')}</div>
    </main>${footer()}`;
  }

  function formulasView() {
    return `<main>
      <div class="page-title-row"><div><span class="eyebrow">Consulta rápida</span><h1>Guia de <span class="gradient-text">métodos</span>.</h1><p class="lead">A fórmula é consequência da interpretação. Use as perguntas abaixo para encontrar o caminho correto.</p></div><button class="btn btn-primary" data-action="open-config" data-mode="mixed">Testar os métodos →</button></div>
      <section class="panel config-panel" style="margin-bottom:18px">
        <h2>Roteiro para decidir</h2>
        <div class="topic-select-grid" style="margin-top:17px">
          <div class="topic-option" style="cursor:default"><span class="topic-glyph">01</span><span><strong>A ordem importa?</strong><small>Se não, investigue uma combinação. Se sim, pode ser arranjo ou permutação.</small></span></div>
          <div class="topic-option" style="cursor:default"><span class="topic-glyph">02</span><span><strong>Todos os elementos serão usados?</strong><small>Se todos forem ordenados, pense em permutação. Se usar só parte, pense em arranjo.</small></span></div>
          <div class="topic-option" style="cursor:default"><span class="topic-glyph">03</span><span><strong>Há repetição?</strong><small>Veja se um elemento pode aparecer novamente ou se existem elementos iguais.</small></span></div>
          <div class="topic-option" style="cursor:default"><span class="topic-glyph">04</span><span><strong>As escolhas são etapas?</strong><small>Quando há decisões sucessivas, o PFC costuma ser o caminho mais direto.</small></span></div>
        </div>
      </section>
      <div class="section-head"><div><span class="eyebrow">Tabela de referência</span><h2>Compare antes de calcular</h2></div></div>
      <div class="comparison-wrap"><table><thead><tr><th>Método</th><th>Ordem</th><th>Usa todos?</th><th>Repetição</th><th>Fórmula</th></tr></thead><tbody>
        <tr><td>Permutação simples</td><td>Importa</td><td>Sim</td><td>Não há elementos repetidos</td><td>P(n) = n!</td></tr>
        <tr><td>Permutação com repetição</td><td>Importa</td><td>Sim</td><td>Há elementos iguais</td><td>n! / (a! · b! · ...)</td></tr>
        <tr><td>Permutação circular</td><td>Importa em círculo</td><td>Sim</td><td>Elementos distintos</td><td>(n − 1)!</td></tr>
        <tr><td>Arranjo simples</td><td>Importa</td><td>Não</td><td>Não</td><td>A(n,p) = n! / (n − p)!</td></tr>
        <tr><td>Arranjo com repetição</td><td>Importa</td><td>Não</td><td>Sim, livre</td><td>nᵖ</td></tr>
        <tr><td>Combinação simples</td><td>Não importa</td><td>Não</td><td>Não</td><td>C(n,p) = n! / [p!(n − p)!]</td></tr>
        <tr><td>Combinação com repetição</td><td>Não importa</td><td>Não</td><td>Sim, livre</td><td>C(n + p − 1,p)</td></tr>
        <tr><td>Princípio Fundamental</td><td>Depende das etapas</td><td>Depende</td><td>Depende</td><td>Multiplicar etapas; somar casos</td></tr>
      </tbody></table></div>
      <div class="section-head"><div><span class="eyebrow">Atenção às diferenças</span><h2>Parecem iguais, mas não são</h2></div></div>
      <div class="lesson-grid">
        <article class="lesson-card"><span class="lesson-mark">↗</span><h3>Pódio × comissão</h3><p>Em um pódio, 1º e 2º lugares são diferentes: a ordem importa. Em uma comissão sem cargos, trocar os nomes não cria outro grupo.</p><div class="lesson-example">Pódio: arranjo. Comissão: combinação.</div></article>
        <article class="lesson-card"><span class="lesson-mark">↻</span><h3>Senha × escolha de sabores</h3><p>Em uma senha, a posição dos símbolos importa. Na seleção de sabores, escolher morango e chocolate é a mesma escolha independentemente da ordem.</p><div class="lesson-example">Senha: arranjo com repetição. Sabores: combinação com repetição.</div></article>
        <article class="lesson-card"><span class="lesson-mark">◉</span><h3>Fila × mesa redonda</h3><p>Na fila existe uma primeira posição. Em uma mesa circular, girar todas as pessoas mantém a disposição.</p><div class="lesson-example">Fila: n!. Mesa circular: (n − 1)!.</div></article>
        <article class="lesson-card"><span class="lesson-mark">✳</span><h3>Etapas × alternativas</h3><p>Montar um look exige uma peça de cada categoria, então multiplicamos. Escolher entre caminhos diferentes significa contar cada caso e somar.</p><div class="lesson-example">Juntos: multiplicação. Um ou outro: soma dos casos.</div></article>
        <article class="lesson-card"><span class="lesson-mark">?</span><h3>Quando faltam informações</h3><p>Se o enunciado não informa a quantidade de opções, a regra de repetição ou uma restrição que altera as escolhas, talvez não exista um resultado único. Não invente dados para encaixar uma fórmula.</p><div class="lesson-example">Palavras isoladas não decidem o método. O que vale são as condições completas do problema.</div></article>
      </div>
    </main>${footer()}`;
  }

  function elapsedSeconds(game) {
    const accumulated = Number(game.elapsedBase || 0);
    if (!game.lastResumedAt) return Math.max(0, accumulated);
    return Math.max(0, accumulated + Math.floor((Date.now() - game.lastResumedAt) / 1000));
  }

  function timeText(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  function formatAnswer(value) {
    try { return E.formatBigInt(BigInt(value)); } catch { return String(value); }
  }

  function currentGameQuestion() {
    const game = state.activeGame;
    return game?.questions?.[game.index] || null;
  }

  function gameView() {
    const game = state.activeGame;
    if (!game) return homeView();
    const q = currentGameQuestion();
    if (!q) return homeView();
    game.current ||= { method: null, input: '', choice: null, hintLevel: 0, showSolution: false, submitted: null, revealed: false };
    const cur = game.current;
    const progress = Math.round((game.index / game.total) * 100);
    const methodStatus = cur.submitted ? (cur.submitted.methodCorrect ? 'correct' : 'wrong') : '';
    const hintText = cur.hintLevel > 0 ? q.hints[Math.min(cur.hintLevel - 1, q.hints.length - 1)] : '';
    const hintLabel = cur.hintLevel === 1 ? 'Dica de interpretação' : cur.hintLevel === 2 ? 'Dica de método' : 'Dica de cálculo';
    const isDuel = game.mode === 'duel';
    const currentPlayer = isDuel ? game.players[game.playerTurn] : null;
    const timer = game.mode === 'exam' ? Math.max(0, game.timeLimit - elapsedSeconds(game)) : elapsedSeconds(game);
    const timerLabel = game.mode === 'exam' ? 'Restante' : 'Tempo';
    const showTimer = game.mode === 'exam' || game.timed;
    const showNumeric = !q.askMethodOnly;
    const feedback = cur.submitted ? renderFeedback(q, cur.submitted) : '';
    return `<main>
      <div class="game-top"><div><span class="game-mode">${esc(MODE_NAMES[game.mode] || 'Partida')}${isDuel ? ` · vez de ${esc(currentPlayer.name)}` : ''}</span><div style="margin-top:7px;color:var(--muted);font-size:10px">${isDuel ? `Jogador 1: ${game.players[0].score} pts · Jogador 2: ${game.players[1].score} pts` : `Pontos nesta partida: ${game.score}`}</div></div><div class="game-top-right">${showTimer ? `<span class="pill">${timerLabel} <strong id="gameTimer">${timeText(timer)}</strong></span>` : ''}<span class="pill">Sequência <strong>${game.streak}×</strong></span><button class="icon-btn" data-action="leave-game" title="Sair da partida" aria-label="Sair da partida">×</button></div></div>
      <div class="game-progress"><div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div><small>Questão ${game.index + 1} / ${game.total}</small></div>
      <div class="game-layout">
        <section class="panel question-card">
          <div class="question-heading"><span class="question-tag">${esc(q.topicLabel)} · ${q.kind === 'choice' ? 'Múltipla escolha' : q.askMethodOnly ? 'Interpretação' : 'Resposta aberta'}</span><span class="difficulty-tag">${esc(({ iniciante: 'Iniciante', intermediario: 'Intermediário', avancado: 'Avançado' })[q.difficulty])}</span></div>
          <h2>${esc(q.title)}</h2>
          <p class="statement">${esc(q.statement)}</p>
          <div class="method-block">
            <div class="step-label"><span class="step-number">1</span> ${q.askMethodOnly ? 'Identifique o método de contagem' : 'Qual estratégia resolve o problema?'}</div>
            <div class="method-grid">${E.METHODS.map(method => `<button class="method-option ${cur.method === method.id ? 'selected' : ''} ${cur.submitted && method.id === q.method ? 'correct' : cur.submitted && cur.method === method.id ? 'wrong' : ''}" data-action="select-method" data-method="${method.id}" ${cur.submitted ? 'disabled' : ''} aria-pressed="${cur.method === method.id}">${esc(method.short)}</button>`).join('')}</div>
            <p class="answer-note">Dica: observe se a ordem importa, se todos serão usados e se a repetição é permitida.</p>
          </div>
          ${showNumeric ? `<form id="answerForm" class="answer-area">
            <div class="step-label"><span class="step-number">2</span> ${q.kind === 'choice' ? 'Escolha o resultado' : q.askExpression ? 'Monte a expressão matemática' : 'Agora faça o cálculo'}</div>
            ${q.kind === 'choice' ? `<div class="choice-grid">${q.choices.map((choice, index) => `<button type="button" class="choice-option ${cur.choice === choice ? 'selected' : ''} ${cur.submitted && choice === q.answer ? 'correct' : cur.submitted && cur.choice === choice ? 'wrong' : ''}" data-action="select-choice" data-choice="${esc(choice)}" ${cur.submitted ? 'disabled' : ''}><span class="choice-letter">${String.fromCharCode(65 + index)}</span><span class="choice-value">${esc(formatAnswer(choice))}</span></button>`).join('')}</div>` : `<div class="answer-row"><input class="control" id="answerInput" name="answer" maxlength="240" inputmode="text" autocomplete="off" placeholder="${q.askExpression ? 'Monte a expressão de contagem' : 'Digite o resultado ou uma expressão'}" value="${esc(cur.input)}" ${cur.submitted ? 'disabled' : ''} aria-label="Sua resposta"><button type="submit" class="btn btn-primary" ${cur.submitted ? 'disabled' : ''}>Conferir resposta <span>✓</span></button></div><p class="answer-note">${q.askExpression ? 'Mostre a operação que representa a contagem; não informe apenas o resultado final.' : 'Aceita números inteiros e expressões como'} ${q.askExpression ? '' : '<strong>6!</strong>, <strong>10!/(2!×3!)</strong> ou <strong>4^3</strong>.'}</p>`}
            ${q.kind === 'choice' ? `<div style="margin-top:12px"><button type="submit" class="btn btn-primary" ${cur.submitted ? 'disabled' : ''}>Conferir escolha <span>✓</span></button></div>` : ''}
            ${transientError ? `<p class="answer-note" role="alert" style="color:var(--red)">${esc(transientError)}</p>` : ''}
          </form>` : `<div class="answer-area"><div class="step-label"><span class="step-number">2</span> Resposta de interpretação</div><p class="answer-note">Nesta questão, o objetivo é identificar o método adequado. Não é necessário calcular o resultado.</p><button class="btn btn-primary" data-action="submit-method" ${cur.submitted ? 'disabled' : ''}>Conferir método <span>✓</span></button></div>`}
          ${feedback}
          ${cur.submitted && cur.showSolution ? renderSolution(q) : ''}
        </section>
        <aside class="game-aside">
          <section class="panel aside-panel"><div class="aside-topline"><strong>Laboratório de pistas</strong><span>${cur.hintLevel}/2 dicas</span></div>${hintText ? `<div class="hint-card"><small>${hintLabel}</small><p>${esc(hintText)}</p></div>` : `<p style="color:var(--muted);font-size:10px;line-height:1.7;margin:0 0 12px">Precisa de um empurrão? Revele uma dica de cada vez, sem entregar o resultado completo.</p>`}<div class="aside-actions"><button class="btn btn-secondary" data-action="hint" ${cur.submitted || cur.hintLevel >= q.hints.length ? 'disabled' : ''}>Revelar próxima dica <span>⌄</span></button><button class="btn btn-quiet" data-action="toggle-solution" ${!cur.submitted ? 'disabled' : ''}>${cur.showSolution ? 'Ocultar resolução' : 'Ver resolução completa'}</button></div></section>
          <section class="panel aside-panel"><div class="aside-topline"><strong>Referência rápida</strong><span>Fórmula</span></div><div class="formula-box">${esc(E.methodById(q.method).formula)}</div><p style="margin:11px 0 0;color:var(--muted);font-size:10px;line-height:1.65">${esc(E.methodById(q.method).label)}. A escolha final depende das condições descritas no enunciado.</p></section>
          ${isDuel ? `<section class="panel aside-panel"><div class="aside-topline"><strong>Placar do duelo</strong><span>ao vivo</span></div>${game.players.map((player, index) => `<div class="summary-line"><span>${index === 0 ? '♙' : '♟'} ${esc(player.name)}</span><strong>${player.score} pts</strong></div>`).join('')}</section>` : `<section class="panel aside-panel"><div class="aside-topline"><strong>Como pontuar</strong><span>por questão</span></div><div class="summary-line"><span>Acerto sem dica</span><strong>100 pts</strong></div><div class="summary-line"><span>Com dica</span><strong>95–90 pts</strong></div><div class="summary-line"><span>Após revelar solução</span><strong>0 pts</strong></div><p style="margin:10px 0 0;color:var(--muted);font-size:9px;line-height:1.6">A cada três acertos seguidos, você recebe bônus de sequência.</p></section>`}
        </aside>
      </div>
      <div class="game-bottom"><small>Você pode sair e continuar depois: sua partida é salva automaticamente neste dispositivo.</small>${cur.submitted ? `<button class="btn btn-primary" data-action="next-question">${game.index + 1 >= game.total ? 'Ver resultado' : isDuel ? `Passar para ${esc(game.players[1 - game.playerTurn].name)}` : 'Próxima questão'} <span>→</span></button>` : `<button class="btn btn-quiet" data-action="leave-game">Salvar e sair</button>`}</div>
    </main>${footer()}`;
  }

  function renderFeedback(q, result) {
    if (result.correct) {
      return `<div class="feedback success"><h3>✓ Muito bem! Você encontrou o caminho.</h3><p>${q.askMethodOnly ? `O método correto é ${esc(E.methodById(q.method).label)}.` : `Resposta correta: <strong>${esc(formatAnswer(q.answer))}</strong>. ${result.points} pontos foram adicionados${result.points > 0 ? ' à sua partida' : ''}.`}</p><div class="feedback-actions"><button class="btn btn-quiet" data-action="toggle-solution">${result.showSolution ? 'Ocultar resolução' : 'Ver passo a passo'}</button></div></div>`;
    }
    return `<div class="feedback error"><h3>↗ ${esc(result.diagnosis?.title || 'Vamos revisar esse raciocínio.')}</h3><p>${esc(result.diagnosis?.message || 'Compare sua estratégia com as condições do enunciado e tente identificar onde a contagem mudou.')}</p><div class="feedback-actions"><button class="btn btn-secondary" data-action="similar-question">Tentar uma questão parecida</button><button class="btn btn-quiet" data-action="toggle-solution">${result.showSolution ? 'Ocultar solução' : 'Revelar solução'}</button><button class="btn btn-quiet" data-action="next-question">Próxima questão →</button></div></div>`;
  }

  function renderSolution(q) {
    return `<div class="explanation-card"><h3>Resolução passo a passo</h3><p style="margin:0 0 10px;color:var(--muted);font-size:10px;line-height:1.6">${esc(q.why)}</p>${q.steps.map((step, index) => `<div class="solution-step"><span>${index + 1}</span><div>${esc(step)}</div></div>`).join('')}<p style="margin:10px 0 0;color:var(--cyan);font-size:11px;font-weight:800">Conclusão: ${esc(q.askMethodOnly ? E.methodById(q.method).label : `${formatAnswer(q.answer)} possibilidades`)}.</p></div>`;
  }

  function statsView() {
    const stats = state.stats;
    const accuracy = stats.answered ? Math.round(stats.correct / stats.answered * 100) : 0;
    const topics = E.TOPICS.map(topic => ({ ...topic, correct: stats.topicCorrect[topic.id] || 0, wrong: stats.topicMistakes[topic.id] || 0 }));
    return `<main>
      <div class="page-title-row"><div><span class="eyebrow">Painel do estudante</span><h1>Seu progresso, <span class="gradient-text">em números.</span></h1><p class="lead">Acompanhe os acertos, descubra quais conteúdos merecem revisão e veja como seu raciocínio está evoluindo.</p></div><button class="btn btn-primary" data-action="open-config" data-mode="review">Revisar pontos fracos →</button></div>
      <section class="stats-overview">
        <div class="stats-card"><span class="panel-label">Aproveitamento</span><strong>${accuracy}%</strong><span>respostas corretas</span></div>
        <div class="stats-card"><span class="panel-label">Questões respondidas</span><strong>${stats.answered}</strong><span>${stats.correct} acertos · ${stats.wrong} erros</span></div>
        <div class="stats-card"><span class="panel-label">Pontuação acumulada</span><strong>${stats.score.toLocaleString('pt-BR')}</strong><span>pontos conquistados</span></div>
        <div class="stats-card"><span class="panel-label">Maior sequência</span><strong>${stats.bestStreak}×</strong><span>acertos consecutivos</span></div>
      </section>
      <section class="panel config-panel" style="margin-bottom:17px"><div class="section-head" style="margin-top:0"><div><span class="eyebrow">Domínio por assunto</span><h2>Seu mapa de estudos</h2><p>Os acertos e erros são contabilizados enquanto você joga.</p></div></div>${topics.map(topic => { const total = topic.correct + topic.wrong; const percent = total ? Math.round(topic.correct / total * 100) : 0; return `<div style="display:grid;grid-template-columns:minmax(100px,1fr) 2fr auto;gap:12px;align-items:center;padding:11px 0;border-bottom:1px solid var(--line)"><div><strong style="font-size:11px">${esc(topic.short)}</strong><small style="display:block;color:var(--muted);font-size:9px;margin-top:3px">${topic.correct} acertos · ${topic.wrong} erros</small></div><div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div><span style="font-family:'DM Mono';font-size:10px;color:var(--soft)">${total ? `${percent}%` : '—'}</span></div>`; }).join('')}</section>
      <section class="panel config-panel" style="margin-bottom:17px"><div class="section-head" style="margin-top:0"><div><span class="eyebrow">Progressão</span><h2>Fases de domínio</h2><p>As fases avançam por desempenho real; todos os assuntos continuam disponíveis para estudo.</p></div></div><div class="topic-select-grid"><div class="lesson-card"><span class="lesson-mark">01</span><h3>Fundamentos</h3><p>Disponível desde o início. Aprenda a reconhecer cada situação.</p><span class="pill">Desbloqueado</span></div><div class="lesson-card"><span class="lesson-mark">02</span><h3>Explorador</h3><p>Conquiste 5 acertos para liberar questões intermediárias.</p><div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, stats.correct / 5 * 100)}%"></div></div><small style="color:var(--muted)">${Math.min(5, stats.correct)}/5 acertos ${stats.correct >= 5 ? '· desbloqueado' : ''}</small></div><div class="lesson-card"><span class="lesson-mark">03</span><h3>Mestre das possibilidades</h3><p>Conquiste 15 acertos para liberar desafios avançados.</p><div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, stats.correct / 15 * 100)}%"></div></div><small style="color:var(--muted)">${Math.min(15, stats.correct)}/15 acertos ${stats.correct >= 15 ? '· desbloqueado' : ''}</small></div></div></section>
      <section class="panel config-panel" style="margin-bottom:17px"><div class="section-head" style="margin-top:0"><div><span class="eyebrow">Conquistas</span><h2>Marcos da jornada</h2></div></div><div class="topic-select-grid">${[{id:'first-game',title:'Primeira experiência',desc:'Concluiu a primeira partida.'},{id:'streak-3',title:'Em sequência',desc:'Acertou pelo menos 3 questões consecutivas.'},{id:'all-topics',title:'Mapa completo',desc:'Conquistou pelo menos um acerto em cada assunto.'}].map(item => `<div class="topic-option" style="cursor:default"><span class="topic-glyph">${state.achievements.includes(item.id) ? '✓' : '·'}</span><span><strong>${esc(item.title)}</strong><small>${esc(item.desc)} ${state.achievements.includes(item.id) ? 'Conquistada.' : 'Ainda não conquistada.'}</small></span></div>`).join('')}</div></section>
      <section class="panel config-panel"><div class="section-head" style="margin-top:0"><div><span class="eyebrow">Registro local</span><h2>Partidas recentes</h2></div></div>${state.history.length ? `<div class="history-list">${state.history.slice(0, 10).map(item => `<div class="history-item"><div><strong>${esc(item.modeName)}${item.players ? ` · ${esc(item.players.join(' × '))}` : ''}</strong><small>${new Date(item.finishedAt).toLocaleString('pt-BR')} · ${item.correct}/${item.total} acertos · ${timeText(item.elapsed)}</small></div><span class="history-score">${item.score} pts</span></div>`).join('')}</div>` : `<div class="empty-state">Você ainda não concluiu uma partida. Escolha um modo de jogo e seu histórico aparecerá aqui.</div>`}</section>
    </main>${footer()}`;
  }

  function settingsView() {
    return `<main>
      <div class="page-title-row"><div><span class="eyebrow">Preferências</span><h1>Seu laboratório, <span class="gradient-text">seu ritmo.</span></h1><p class="lead">Ajuste a experiência e gerencie os dados salvos neste dispositivo.</p></div></div>
      <div class="settings-layout">
        <section class="panel settings-panel"><h2>Experiência de jogo</h2>
          <div class="toggle-row"><div><strong>Efeitos sonoros</strong><small>Toques discretos para ações, acertos e erros.</small></div><input class="switch" type="checkbox" id="soundToggle" ${state.settings.sound ? 'checked' : ''} aria-label="Efeitos sonoros"></div>
          <div class="range-row"><label for="volumeRange">Volume</label><input type="range" id="volumeRange" min="0" max="100" value="${state.settings.volume}"><strong id="volumeValue">${state.settings.volume}%</strong></div>
          <div class="toggle-row"><div><strong>Reduzir animações</strong><small>Desativa movimentos que não são essenciais.</small></div><input class="switch" type="checkbox" id="motionToggle" ${state.settings.reduceMotion ? 'checked' : ''} aria-label="Reduzir animações"></div>
          <div class="field" style="margin-top:22px"><label class="form-label" for="settingsName">Apelido do jogador</label><div class="answer-row"><input class="control" id="settingsName" maxlength="22" value="${esc(state.profile.name)}"><button class="btn btn-secondary" data-action="save-name">Salvar</button></div></div>
        </section>
        <aside class="panel settings-panel"><h2>Seus dados</h2><p style="color:var(--muted);font-size:11px;line-height:1.7">Seu perfil, preferências, resultados e partida em andamento ficam salvos no armazenamento local do navegador. Nada é enviado para um servidor.</p><div class="notice" style="margin:15px 0"><span>ⓘ</span><span>Ao apagar os dados, seu histórico, suas conquistas e as partidas salvas serão removidos deste navegador.</span></div><button class="btn btn-danger" data-action="confirm-reset">Apagar dados locais</button></aside>
      </div>
    </main>${footer()}`;
  }

  function resultView() {
    const result = state.lastResult;
    if (!result) return homeView();
    const accuracy = result.total ? Math.round(result.correct / result.total * 100) : 0;
    const title = result.timedOut ? 'O tempo terminou.' : result.mode === 'duel' ? 'Duelo encerrado!' : accuracy >= 80 ? 'Excelente desempenho!' : accuracy >= 55 ? 'Boa evolução!' : 'O próximo passo é aprender.';
    return `<main>
      <section class="result-hero"><span class="eyebrow">Partida concluída</span><h1>${esc(title)}</h1><p class="lead">${result.timedOut ? `O tempo da prova terminou. Você respondeu ${result.correct + result.wrong} de ${result.total} questões; confira seus acertos e retome os assuntos que ainda precisam de prática.` : result.mode === 'duel' ? `O duelo entre ${esc(result.players[0])} e ${esc(result.players[1])} terminou. Veja o placar final e os conteúdos praticados.` : `Você concluiu ${result.total} questões no ${esc(result.modeName.toLowerCase())}. Mais importante que a pontuação é entender o raciocínio por trás das respostas.`}</p></section>
      ${result.mode === 'duel' ? `<section class="result-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="result-stat"><span>${esc(result.players[0])}</span><strong>${result.playerScores[0]} pts</strong><span>${result.playerCorrect[0]} acertos</span></div><div class="result-stat"><span>${esc(result.players[1])}</span><strong>${result.playerScores[1]} pts</strong><span>${result.playerCorrect[1]} acertos</span></div></section>` : `<section class="result-grid"><div class="result-stat"><span>Acertos</span><strong>${result.correct}/${result.total}</strong><span>questões corretas</span></div><div class="result-stat"><span>Aproveitamento</span><strong>${accuracy}%</strong><span>do total respondido</span></div><div class="result-stat"><span>Pontuação</span><strong>${result.score}</strong><span>pontos nesta partida</span></div><div class="result-stat"><span>Tempo</span><strong>${timeText(result.elapsed)}</strong><span>tempo utilizado</span></div><div class="result-stat"><span>Dicas</span><strong>${result.hintsUsed}</strong><span>pistas utilizadas</span></div></section>`}
      <div class="result-bottom">
        <section class="panel result-panel"><span class="eyebrow">O que foi praticado</span><h2 style="margin-top:9px">Resumo por assunto</h2>${result.topicSummary.length ? result.topicSummary.map(item => `<div class="topic-result-row"><span class="result-mark">${esc(item.icon)}</span><strong>${esc(item.label)}</strong><small>${item.correct} acertos · ${item.wrong} erros</small></div>`).join('') : `<p class="lead">Nenhuma resposta foi registrada.</p>`}</section>
        <section class="panel result-panel"><span class="eyebrow">Seu desempenho</span><h2 style="margin-top:9px">O que vem agora?</h2><p style="color:var(--muted);font-size:11px;line-height:1.7">${result.wrong ? `Você teve ${result.wrong} respostas incorretas. O modo revisão pode retomar esses assuntos e apresentar outras questões para consolidar a ideia.` : 'Você concluiu a sequência sem erros. Experimente aumentar a dificuldade ou misturar conteúdos para seguir avançando.'}</p><div class="result-actions"><button class="btn btn-primary" data-action="open-config" data-mode="review">Revisar agora →</button><button class="btn btn-secondary" data-action="home">Voltar ao início</button></div></section>
      </div>
      <section class="panel result-panel" style="margin-top:15px"><div class="section-head" style="margin-top:0"><div><span class="eyebrow">Suas respostas</span><h2>Revisão da partida</h2></div></div>${result.answers.map((answer, index) => `<div class="history-item"><div><strong>${answer.correct ? '✓' : '×'} Questão ${index + 1} · ${esc(answer.topicLabel)}</strong><small>${answer.correct ? 'Acertou' : `Resposta correta: ${esc(answer.answerLabel)}`} · Método: ${esc(answer.methodLabel)}</small></div><span class="history-score">${answer.points} pts</span></div>`).join('')}</section>
    </main>${footer()}`;
  }

  function render() {
    document.body.classList.toggle('reduce-motion', !!state.settings.reduceMotion);
    let content;
    if (screen === 'welcome') content = welcomeView();
    else if (screen === 'home') content = homeView();
    else if (screen === 'config') content = configView();
    else if (screen === 'tutorial') content = tutorialView();
    else if (screen === 'formulas') content = formulasView();
    else if (screen === 'game') content = gameView();
    else if (screen === 'stats') content = statsView();
    else if (screen === 'settings') content = settingsView();
    else if (screen === 'result') content = resultView();
    else content = homeView();
    app.innerHTML = `${screen === 'welcome' ? '' : header(screen)}${content}${modal ? modalView() : ''}`;
    if (screen === 'game') startTimer(); else stopTimer();
    persist();
  }

  function modalView() {
    if (modal === 'leave') return `<div class="modal-backdrop" role="presentation"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><h2 id="modalTitle">Salvar e sair da partida?</h2><p>Seu progresso será mantido neste dispositivo. Você poderá retomar do ponto em que parou.</p><div class="modal-actions"><button class="btn btn-quiet" data-action="cancel-modal">Continuar jogando</button><button class="btn btn-primary" data-action="confirm-leave">Salvar e sair</button></div></section></div>`;
    if (modal === 'reset') return `<div class="modal-backdrop" role="presentation"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><h2 id="modalTitle">Apagar todo o progresso?</h2><p>Esta ação remove o perfil, as configurações, as conquistas, o histórico e qualquer partida salva neste navegador. Não é possível desfazer.</p><div class="modal-actions"><button class="btn btn-quiet" data-action="cancel-modal">Cancelar</button><button class="btn btn-danger" data-action="do-reset">Apagar tudo</button></div></section></div>`;
    return '';
  }

  function startTimer() {
    stopTimer();
    if (!state.activeGame || (!state.activeGame.timed && state.activeGame.mode !== 'exam')) return;
    gameTimer = setInterval(() => {
      const game = state.activeGame;
      if (!game || screen !== 'game') return;
      const timer = document.getElementById('gameTimer');
      const remaining = game.mode === 'exam' ? Math.max(0, game.timeLimit - elapsedSeconds(game)) : elapsedSeconds(game);
      if (timer) timer.textContent = timeText(remaining);
      if (game.mode === 'exam' && remaining <= 0) finishGame(true);
      else persist();
    }, 1000);
  }

  function stopTimer() {
    if (gameTimer) clearInterval(gameTimer);
    gameTimer = null;
  }

  function openConfig(mode) {
    selectedMode = mode || 'practice';
    selectedTopic = 'pfc';
    selectedDifficulty = 'iniciante';
    questionCount = 8;
    timed = false;
    setScreen('config');
  }

  function chooseQuestionTopics(game) {
    const all = E.TOPICS.map(topic => topic.id);
    if (game.mode === 'practice') return Array(game.total).fill(game.topic);
    if (game.mode === 'review') {
      const scores = all.map(id => ({ id, mistakes: state.stats.topicMistakes[id] || 0, correct: state.stats.topicCorrect[id] || 0 }));
      scores.sort((a, b) => (b.mistakes - b.correct * .3) - (a.mistakes - a.correct * .3));
      const weighted = scores.filter(item => item.mistakes > 0).map(item => item.id);
      const pool = weighted.length ? weighted.slice(0, Math.max(2, Math.min(4, weighted.length))) : all;
      return Array.from({ length: game.total }, () => pool[Math.floor(Math.random() * pool.length)]);
    }
    return Array.from({ length: game.total }, () => all[Math.floor(Math.random() * all.length)]);
  }

  function beginGame(config) {
    const mode = config.mode;
    const total = mode === 'challenge' ? 10 : mode === 'exam' ? 12 : mode === 'duel' ? 6 : config.count;
    const topics = chooseQuestionTopics({ mode, total, topic: config.topic });
    const players = mode === 'duel' ? [{ name: config.playerOne, score: 0, correct: 0 }, { name: config.playerTwo, score: 0, correct: 0 }] : null;
    const seenStatements = new Set();
    const questions = topics.map(topic => {
      let question = E.makeQuestion(topic, config.difficulty);
      let attempts = 0;
      while (seenStatements.has(question.statement) && attempts < 20) {
        question = E.makeQuestion(topic, config.difficulty);
        attempts += 1;
      }
      seenStatements.add(question.statement);
      return question;
    });
    const game = {
      mode, modeName: MODE_NAMES[mode], topic: config.topic, difficulty: config.difficulty,
      total, index: 0, questions,
      startedAt: Date.now(), elapsedBase: 0, lastResumedAt: Date.now(), timeLimit: mode === 'exam' ? 12 * 60 : null, timed: mode === 'exam' || !!config.timed,
      score: 0, correct: 0, wrong: 0, streak: 0, bestStreak: 0,
      hintsUsed: 0, revealedCount: 0, answers: [], topicSummary: {},
      current: { method: null, input: '', choice: null, hintLevel: 0, showSolution: false, submitted: null, revealed: false },
      players, playerTurn: 0
    };
    state.activeGame = game;
    setScreen('game');
  }

  function submitCurrent(answerOverride) {
    const game = state.activeGame;
    if (!game) return;
    const q = currentGameQuestion();
    const cur = game.current;
    if (cur.submitted) return;
    if (!cur.method) {
      transientError = 'Escolha primeiro o método de contagem.';
      render();
      return;
    }
    let value = null;
    let raw = '';
    if (!q.askMethodOnly) {
      if (q.kind === 'choice') {
        raw = cur.choice || '';
        if (!raw) { transientError = 'Selecione uma alternativa.'; render(); return; }
        value = BigInt(raw);
      } else {
        raw = answerOverride ?? cur.input ?? '';
        if (q.askExpression && /^\d+(?:[. ]\d{3})*$/.test(String(raw).trim())) { transientError = 'Esta questão pede a expressão de contagem, não apenas o resultado final.'; render(); return; }
        if (!String(raw).trim()) { transientError = 'Digite sua resposta antes de conferir.'; render(); return; }
        try { value = E.normalizeAnswer(String(raw)); }
        catch (error) { transientError = error.message; render(); return; }
      }
    }
    const methodCorrect = cur.method === q.method;
    const correct = q.askMethodOnly ? methodCorrect : methodCorrect && value === BigInt(q.answer);
    const diagnosis = correct ? null : E.diagnose(q, cur.method, value, raw);
    let points = 0;
    if (correct) {
      const hintPenalty = Math.min(15, cur.hintLevel * 5);
      points = cur.revealed ? 0 : Math.max(0, 100 - hintPenalty);
      if (game.streak + 1 > 0 && (game.streak + 1) % 3 === 0) points += 10;
      game.correct += 1;
      game.streak += 1;
      game.bestStreak = Math.max(game.bestStreak, game.streak);
      if (game.players) {
        game.players[game.playerTurn].score += points;
        game.players[game.playerTurn].correct += 1;
      }
      game.score += points;
      state.stats.correct += 1;
      state.stats.topicCorrect[q.topic] = (state.stats.topicCorrect[q.topic] || 0) + 1;
      playTone('correct');
    } else {
      game.wrong += 1;
      game.streak = 0;
      state.stats.wrong += 1;
      state.stats.topicMistakes[q.topic] = (state.stats.topicMistakes[q.topic] || 0) + 1;
      playTone('wrong');
    }
    state.stats.answered += 1;
    state.stats.bestStreak = Math.max(state.stats.bestStreak, game.bestStreak);
    const response = { correct, points, diagnosis, methodCorrect, value: value === null ? null : value.toString(), method: cur.method, revealed: cur.revealed };
    cur.submitted = response;
    game.topicSummary[q.topic] ||= { correct: 0, wrong: 0 };
    game.topicSummary[q.topic][correct ? 'correct' : 'wrong'] += 1;
    game.answers.push({ correct, points, topic: q.topic, topicLabel: q.topicLabel, answer: q.answer, method: q.method, methodLabel: E.methodById(q.method).short, value: response.value, methodSelected: cur.method });
    transientError = '';
    persist();
    render();
  }

  function revealSolution() {
    const game = state.activeGame;
    if (!game || !game.current.submitted) return;
    const cur = game.current;
    cur.showSolution = !cur.showSolution;
    cur.submitted.showSolution = cur.showSolution;
    if (cur.showSolution && !cur.revealed) {
      cur.revealed = true;
      game.revealedCount += 1;
      if (cur.submitted.correct) {
        game.score = Math.max(0, game.score - cur.submitted.points);
        if (game.players) game.players[game.playerTurn].score = Math.max(0, game.players[game.playerTurn].score - cur.submitted.points);
        cur.submitted.points = 0;
        const lastAnswer = game.answers[game.answers.length - 1];
        if (lastAnswer) lastAnswer.points = 0;
      }
    }
    render();
  }

  function nextQuestion() {
    const game = state.activeGame;
    if (!game) return;
    if (game.index + 1 >= game.total) { finishGame(false); return; }
    game.index += 1;
    if (game.players) game.playerTurn = 1 - game.playerTurn;
    game.current = { method: null, input: '', choice: null, hintLevel: 0, showSolution: false, submitted: null, revealed: false };
    transientError = '';
    persist();
    render();
  }

  function finishGame(timedOut) {
    const game = state.activeGame;
    if (!game) return;
    stopTimer();
    const elapsed = elapsedSeconds(game);
    const summary = Object.entries(game.topicSummary).map(([id, totals]) => ({ ...getTopic(id), ...totals }));
    const result = {
      id: `result-${Date.now()}`, mode: game.mode, modeName: game.modeName,
      total: game.total, correct: game.correct, wrong: game.wrong,
      score: game.score, elapsed, hintsUsed: game.hintsUsed,
      revealedCount: game.revealedCount, answers: game.answers,
      topicSummary: summary, finishedAt: Date.now(), timedOut,
      players: game.players ? game.players.map(player => player.name) : null,
      playerScores: game.players ? game.players.map(player => player.score) : null,
      playerCorrect: game.players ? game.players.map(player => player.correct) : null
    };
    state.stats.games += 1;
    state.stats.score += game.score;
    state.history.unshift({ modeName: game.modeName, score: game.score, correct: game.correct, total: game.total, elapsed, finishedAt: Date.now(), players: result.players });
    state.history = state.history.slice(0, 30);
    if (!state.achievements.includes('first-game')) state.achievements.push('first-game');
    if (game.bestStreak >= 3 && !state.achievements.includes('streak-3')) state.achievements.push('streak-3');
    if (E.TOPICS.every(topic => (state.stats.topicCorrect[topic.id] || 0) >= 1) && !state.achievements.includes('all-topics')) state.achievements.push('all-topics');
    state.lastResult = result;
    state.activeGame = null;
    persist();
    setScreen('result');
  }

  function updateInputState() {
    const input = document.getElementById('answerInput');
    if (input && state.activeGame) {
      state.activeGame.current.input = input.value;
      persist();
    }
  }

  function resetAndRender() {
    modal = null;
    render();
  }

  app.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button || button.disabled) return;
    const action = button.dataset.action;
    const topic = button.dataset.topic;
    const mode = button.dataset.mode;
    playTone('click');
    if (action === 'home') { if (state.activeGame && screen === 'game') { modal = 'leave'; render(); } else setScreen('home'); }
    else if (action === 'settings') setScreen('settings');
    else if (action === 'tutorial') setScreen('tutorial');
    else if (action === 'formulas') setScreen('formulas');
    else if (action === 'stats') setScreen('stats');
    else if (action === 'open-config') openConfig(mode || 'practice');
    else if (action === 'choose-topic') { selectedTopic = topic; render(); }
    else if (action === 'lesson-topic') { lessonTopic = topic; render(); }
    else if (action === 'practice-lesson') { selectedTopic = topic || lessonTopic; openConfig('practice'); selectedTopic = topic || lessonTopic; render(); }
    else if (action === 'resume-game') { if (state.activeGame) state.activeGame.lastResumedAt = Date.now(); setScreen('game'); }
    else if (action === 'select-method') {
      const game = state.activeGame; if (!game || game.current.submitted) return;
      game.current.method = button.dataset.method; transientError = ''; persist(); render();
    }
    else if (action === 'select-choice') {
      const game = state.activeGame; if (!game || game.current.submitted) return;
      game.current.choice = button.dataset.choice; transientError = ''; persist(); render();
    }
    else if (action === 'submit-method') submitCurrent();
    else if (action === 'hint') {
      const game = state.activeGame; if (!game || game.current.submitted) return;
      const q = currentGameQuestion();
      if (game.current.hintLevel < q.hints.length) { game.current.hintLevel++; game.hintsUsed++; persist(); render(); }
    }
    else if (action === 'toggle-solution') revealSolution();
    else if (action === 'next-question') nextQuestion();
    else if (action === 'similar-question') {
      const game = state.activeGame; if (!game) return;
      const oldQuestion = currentGameQuestion();
      if (game.current.submitted && !game.current.submitted.correct) {
        game.wrong = Math.max(0, game.wrong - 1);
        if (game.topicSummary[oldQuestion.topic]) game.topicSummary[oldQuestion.topic].wrong = Math.max(0, game.topicSummary[oldQuestion.topic].wrong - 1);
        game.answers.pop();
      }
      game.questions[game.index] = E.makeQuestion(oldQuestion.topic, game.difficulty);
      game.current = { method: null, input: '', choice: null, hintLevel: 0, showSolution: false, submitted: null, revealed: false };
      persist(); render();
    }
    else if (action === 'leave-game') { modal = 'leave'; render(); }
    else if (action === 'cancel-modal') { modal = null; render(); }
    else if (action === 'confirm-leave') { modal = null; if (state.activeGame) { state.activeGame.elapsedBase = elapsedSeconds(state.activeGame); state.activeGame.lastResumedAt = null; } persist(); setScreen('home'); }
    else if (action === 'confirm-reset') { modal = 'reset'; render(); }
    else if (action === 'do-reset') {
      stopTimer(); localStorage.removeItem(STORAGE_KEY); state = structuredClone(DEFAULT_STATE); modal = null; setScreen('welcome');
    }
    else if (action === 'save-name') {
      const input = document.getElementById('settingsName');
      const name = (input?.value || '').trim().slice(0, 22);
      if (!name) { showToast('Digite um apelido para salvar.'); return; }
      state.profile.name = name; persist(); render(); showToast('Apelido atualizado.');
    }
  });

  app.addEventListener('submit', event => {
    if (event.target.id === 'welcomeForm') {
      event.preventDefault();
      const name = new FormData(event.target).get('playerName')?.toString().trim().slice(0, 22);
      if (!name) return;
      state.profile.name = name;
      persist();
      setScreen('home');
    } else if (event.target.id === 'configForm') {
      event.preventDefault();
      const data = new FormData(event.target);
      const difficulty = data.get('difficulty') || selectedDifficulty;
      const count = Number(data.get('questionCount') || questionCount);
      const timer = document.getElementById('timedToggle');
      const config = { mode: selectedMode, topic: selectedTopic, difficulty, count, timed: !!timer?.checked };
      if (selectedMode === 'duel') {
        config.playerOne = data.get('playerOne')?.toString().trim();
        config.playerTwo = data.get('playerTwo')?.toString().trim();
        if (!config.playerOne || !config.playerTwo) { showToast('Informe os nomes dos dois jogadores.'); return; }
        if (config.playerOne.toLowerCase() === config.playerTwo.toLowerCase()) { showToast('Escolha apelidos diferentes para o duelo.'); return; }
      }
      selectedDifficulty = difficulty; questionCount = count; timed = config.timed;
      beginGame(config);
    } else if (event.target.id === 'answerForm') {
      event.preventDefault();
      const game = state.activeGame;
      if (game && currentGameQuestion()?.kind === 'numeric') {
        const value = new FormData(event.target).get('answer')?.toString() || '';
        game.current.input = value;
        submitCurrent(value);
      } else submitCurrent();
    }
  });

  app.addEventListener('input', event => {
    if (event.target.id === 'answerInput' && state.activeGame) {
      state.activeGame.current.input = event.target.value;
      persist();
    }
    if (event.target.id === 'volumeRange') {
      state.settings.volume = Number(event.target.value);
      const label = document.getElementById('volumeValue');
      if (label) label.textContent = `${state.settings.volume}%`;
      persist();
    }
  });

  app.addEventListener('change', event => {
    if (event.target.id === 'difficultySelect') { selectedDifficulty = event.target.value; }
    if (event.target.id === 'questionCount') { questionCount = Number(event.target.value); }
    if (event.target.id === 'timedToggle') { timed = event.target.checked; }
    if (event.target.id === 'soundToggle') { state.settings.sound = event.target.checked; persist(); if (state.settings.sound) playTone('click'); }
    if (event.target.id === 'motionToggle') { state.settings.reduceMotion = event.target.checked; persist(); render(); }
    if (event.target.id === 'volumeRange') { state.settings.volume = Number(event.target.value); persist(); }
  });

  function pauseForReload() {
    if (state.activeGame && screen === 'game' && state.activeGame.lastResumedAt) {
      state.activeGame.elapsedBase = elapsedSeconds(state.activeGame);
      state.activeGame.lastResumedAt = null;
      persist();
    }
  }
  window.addEventListener('beforeunload', pauseForReload);
  window.addEventListener('pagehide', pauseForReload);

  // Restaura diretamente a partida pausada quando o jogador escolhe retomá-la.
  if (state.settings.reduceMotion) document.body.classList.add('reduce-motion');
  render();
})();
