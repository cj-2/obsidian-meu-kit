# Pesquisa (documentação do Obsidian, via Context7, e obsidian.d.ts)

- `ensureSideLeaf(tipo, 'right', { active: false, reveal: false })` e `WorkspaceLeaf.loadIfDeferred()`: desde a 1.7.2, a versão mínima que já exigimos. Vistas adiadas: conferir com `instanceof`.
- `vault.on('create')` dispara para cada arquivo na carga: registrar dentro de `onLayoutReady`.
- `Editor.setSelection`, `scrollIntoView(intervalo, true)` e `focus` posicionam no trecho.
- **Não há API para selo numa aba lateral.** O contador usa `leaf.tabHeaderEl`, que não é documentado: se sumir numa versão futura, o contador deixa de aparecer na aba e o total continua no topo do painel.
- A documentação não garante eventos do vault para `.json` alterado por fora: além dos eventos, o módulo confere a data e o tamanho dos `revisoes.json` a cada 3 s.
