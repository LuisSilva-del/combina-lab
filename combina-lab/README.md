# Combina Lab — Laboratório de Análise Combinatória

Jogo educativo de Análise Combinatória para estudantes do Ensino Médio. O foco não é apenas acertar o resultado: o jogador identifica o método, resolve a questão, recebe um diagnóstico quando erra e pode revelar a solução em etapas.

## Como executar

**Opção mais simples (Windows):** dê dois cliques em `INICIAR.bat`. Ele inicia um servidor local e abre o jogo no navegador. Mantenha a janela do servidor aberta enquanto estiver jogando.

**Opção manual:**

1. Abra um terminal nesta pasta.
2. Execute `py -m http.server 8000` (ou `python -m http.server 8000`).
3. Acesse `http://localhost:8000` no navegador.

O jogo não exige instalação de bibliotecas, banco de dados, conta, API ou conexão com um serviço externo. Depois de carregar os arquivos locais, os cálculos e as partidas funcionam no navegador.

## Modos de jogo

- **Aprender:** aulas curtas com exemplos, fórmulas e perguntas que ajudam a reconhecer o método.
- **Prática:** escolha um assunto, dificuldade e quantidade de questões.
- **Desafio:** sequência de 10 questões com pontuação e bônus por acertos consecutivos.
- **Modo prova:** simulado com 12 questões e cronômetro de 12 minutos.
- **Revisão inteligente:** dá prioridade aos assuntos em que o jogador acumulou mais erros.
- **Modo misto:** combina os oito assuntos.
- **Duelo local:** dois colegas se alternam no mesmo dispositivo e acompanham o placar.

## Conteúdos

1. Princípio Fundamental da Contagem.
2. Fatorial e permutação simples.
3. Permutação com repetição.
4. Permutação circular.
5. Arranjo simples.
6. Arranjo com repetição.
7. Combinação simples.
8. Combinação com repetição.

As questões variam os parâmetros e incluem resposta aberta, múltipla escolha, montagem de expressão e identificação do método. As respostas são calculadas previamente pelo motor matemático e verificadas com inteiros `BigInt`, evitando erros de ponto flutuante em contagens grandes.

## Diagnóstico e pontuação

- A seleção do método é avaliada separadamente do cálculo.
- Respostas numéricas aceitam expressões inteiras, como `6!`, `10!/(2!*3!)` e `4^3`.
- Quando uma resposta incorreta coincide com um erro comum conhecido, o jogo explica o provável deslize.
- Há três níveis de dica: interpretação, método e cálculo.
- Acerto sem dica vale 100 pontos; cada dica reduz 5 pontos, até o limite de 15. A cada três acertos seguidos há um bônus de 10 pontos.
- Revelar a solução completa zera os pontos daquela resposta.

## Arquivos

| Arquivo | Responsabilidade |
|---|---|
| `index.html` | Estrutura e carregamento do jogo. |
| `styles.css` | Identidade visual, animações, acessibilidade e responsividade. |
| `engine.js` | Fórmulas, validação inteira, geração de questões, dicas e diagnósticos. |
| `app.js` | Telas, partidas, pontuação, perfil, histórico e persistência local. |
| `tests/engine.test.js` | Testes automatizados do motor matemático e do banco de questões. |
| `INICIAR.bat` | Inicialização local no Windows. |

## Testes

Com Node.js instalado, dentro desta pasta execute:

```bash
node tests/engine.test.js
```

Ou use:

```bash
npm test
```

Os testes conferem casos conhecidos das fórmulas, domínios e casos de borda, leitura de expressões, alternativas e a consistência matemática de 2.880 questões geradas durante a verificação.

## Dados e privacidade

O perfil usa somente um apelido. Progresso, preferências, conquistas, histórico e partida em andamento ficam em `localStorage` no navegador e dispositivo utilizados. Não existe sincronização em nuvem. O menu de configurações oferece a opção de apagar os dados locais.

O modo Duelo é presencial e local: os participantes usam o mesmo dispositivo. Não é um modo multiplayer pela internet.
