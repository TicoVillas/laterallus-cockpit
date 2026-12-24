![Laterallus Cockpit: veja o que o Claude Code está fazendo, enquanto ele faz](docs/images/banner.png)

<p align="center"><a href="README.md">English</a> · <b>Português</b></p>

**Laterallus Cockpit** é um mod do [Claude Code](https://code.claude.com): um painel ao vivo ao lado do chat e uma faixa fina acima do prompt. De relance, você sabe em que tarefa o Claude está, quais agentes trabalham, quais arquivos mudam, se os testes passam e quanto resta dos seus limites.

![O cockpit: pasta, uso, tarefas e arquivos à esquerda; testes, agentes e comandos em segundo plano à direita; a faixa embaixo](docs/images/panel.png)

<p align="center"><sub>O painel, dividido em duas colunas para caber aqui, e a faixa. Todas as imagens mostram a demonstração embutida.</sub></p>

## Por quê

Um pedido longo fica em silêncio. O Claude divide o trabalho entre agentes, roda comandos em segundo plano e edita arquivos em várias pastas, e o que você vê é uma conversa rolando. Para saber como está indo, você rola a tela ou pergunta e gasta um turno.

O cockpit deixa a resposta num lugar só. Ele apenas observa: não bloqueia nada, não chama modelos e não usa a rede.

## Instalação

Você precisa do Claude Code **2.1.337** ou mais novo (`claude --version`). No seu terminal:

```bash
claude plugin install laterallus-cockpit --marketplace TicoVillas/laterallus-cockpit
```

Reinicie o Claude Code e o painel abre sozinho, no aplicativo (aba Code) e no terminal. Para ver todos os estados sem gastar tokens:

```
/cockpit demo
```

A interface do mod é em inglês.

## O que você vê

### Agents (agentes)

Todos os agentes em atividade, com o que fazem, o modelo, os tokens e uma barra de progresso. Os que terminaram ocupam as vagas que sobram, então dez agentes nunca escondem os que ainda trabalham. As execuções do Codex também aparecem.

![Onze agentes trabalhando, cada um com sua barra; um deles sem sinal](docs/images/agents.png)

### Files (arquivos)

A árvore do projeto, seguindo o Claude: as pastas se abrem sozinhas até o arquivo em uso, e o nome dele se ilumina, roxo na leitura, laranja na escrita e verde no commit. Com marcas do git, linhas alteradas e tamanhos.

![A árvore do projeto com marcas do git; o arquivo que o Claude lê fica roxo](docs/images/files.png)

### Tests (testes)

A última execução de testes, de quem quer que tenha partido: quantos falharam e passaram, e cada falha pelo nome. Clique em uma para ler o erro. Funciona com vitest, jest, pytest, cargo, go, bun, deno e `claude plugin test`.

![Sete testes que falharam, pelo nome, um deles aberto com o erro](docs/images/tests.png)

### A faixa

A tarefa atual com o progresso e, abaixo, o que a sessão já usou: tokens do Claude, dos agentes e do Codex, e os seus limites de 5 horas e 7 dias.

![A tarefa atual, uma linha fina, e os tokens e limites](docs/images/band.png)

**E mais:** a lista de tarefas com o tempo de cada etapa, contexto e limites em anéis que avisam quando vão acabar antes de renovar, comandos em segundo plano, permissões esperando por você e o histórico da sessão. O [guia](docs/guide.md) (em inglês) detalha tudo.

## Privacidade

Nada sai do seu computador. O mod não usa a rede, não chama modelos e não altera nenhuma ferramenta. Ele mostra a descrição ou o nome do programa de um comando, nunca os argumentos, e não lê o conteúdo dos seus arquivos. O erro de um teste que falha aparece como a ferramenta o imprimiu. O [guia](docs/guide.md#what-it-accesses) lista tudo o que ele lê.

## Atualizar e desinstalar

O Claude Code não atualiza sozinho os plugins instalados de um repositório do GitHub, a menos que você ligue essa opção. Basta uma vez: numa sessão no terminal, digite `/plugin`, abra **Marketplaces**, escolha `laterallus-cockpit` e ligue a atualização automática (auto-update). Vale também para o aplicativo no mesmo computador.

Para atualizar manualmente e depois reiniciar o Claude Code:

```bash
claude plugin update laterallus-cockpit@laterallus-cockpit
```

Para remover:

```bash
claude plugin uninstall laterallus-cockpit@laterallus-cockpit
```

## Contribuir

Ideias, relatos de problemas e pull requests são bem-vindos, em português ou inglês. [Abra uma issue](https://github.com/TicoVillas/laterallus-cockpit/issues/new/choose) ou comece pelo [CONTRIBUTING.md](CONTRIBUTING.md).

## Créditos e licença

O quadro Files parte do [claude-code-filetree](https://github.com/data-goblin/claude-code-filetree), de Kurt Buhler, e a leitura dos testes parte do [redgreen](https://github.com/hellosverre/redgreen), de hellosverre, ambos sob MIT. Os ícones vêm do [Material Icon Theme](https://github.com/material-extensions/vscode-material-icon-theme) e do [Lucide](https://lucide.dev). As licenças completas estão em [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

[MIT](LICENSE) © Tiago Villas. Projeto independente da comunidade, sem vínculo com a Anthropic nem endosso dela. Claude e Claude Code são marcas da Anthropic.
