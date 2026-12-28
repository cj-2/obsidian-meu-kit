# Implementation Plan: Revisão no texto

**Spec**: [spec.md](spec.md) · **Research**: [research.md](research.md)

## Summary

Núcleo com registro de módulos ligáveis; módulo `revisoes` com lógica pura (texto plano, localização, plano de edição, registro no JSON) e três adaptadores finos (CodeMirror, modo de leitura, arquivos).

## Technical Context

TypeScript 7, esbuild (bundle CJS), `obsidian` e `@codemirror/*` externos; testes com `node --test` e `jsdom` (só para o DOM). Só desktop/mobile local, sem rede.

## Constitution Check

I módulo em `src/features/revisoes`: OK · II bloqueios antes de editar: OK · III testes antes: OK · IV só campos existentes: OK · V sem rede: OK.

## Estrutura

```
src/main.ts                  plugin: carrega módulos e configurações
src/core/                    feature.ts, gerenciador.ts
src/features/index.ts        lista de módulos
src/features/revisoes/       texto.ts sugestoes.ts edicao.ts registro.ts aplicar.ts (puros)
                             arquivos.ts editor.ts leitura.ts popover.ts index.ts
test/                        um arquivo por módulo puro, leitura/popover com jsdom, fumaça do bundle
```
