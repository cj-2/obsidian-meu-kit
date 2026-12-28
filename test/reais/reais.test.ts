/**
 * Publicações reais, sempre em CÓPIA numa pasta temporária (o blog só é lido).
 * BLOG_DIR: o repositório do blog. REVISOES_DIR (opcional): outra cópia de trabalho de onde vêm
 * os revisoes.json e o revisoes.py (ex.: o worktree da revisão no texto).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { aplicar, type Arquivos } from '../../src/features/revisoes/aplicar';
import { hashesDe, lerRevisoes, marcar, situacaoDe } from '../../src/features/revisoes/sugestoes';
import { planificar } from '../../src/features/revisoes/texto';

const BLOG = process.env.BLOG_DIR;
const REVISOES = process.env.REVISOES_DIR ?? BLOG;

const git = (...args: string[]) => execFileSync('git', ['-C', BLOG!, ...args], { encoding: 'utf8', maxBuffer: 1 << 26 });
const abertas = (texto: string, json: string) => lerRevisoes(json).sugestoes.filter((s) => situacaoDe(s, planificar(texto)) === 'aberta').length;

/** A versão do post (atual ou de um commit) em que mais sugestões estão abertas. */
function antesDasCorrecoes(pasta: string, json: string): string {
  const caminho = `content/posts/${pasta}/index.md`;
  const versoes = [readFileSync(join(BLOG!, caminho), 'utf8')];
  for (const h of git('log', '--all', '--format=%h', '--', caminho).split('\n').filter(Boolean)) {
    try {
      versoes.push(git('show', `${h}:${caminho}`));
    } catch {
      // apagado naquele commit
    }
  }
  return versoes.reduce((melhor, v) => (abertas(v, json) > abertas(melhor, json) ? v : melhor));
}

test('aplica as sugestões em cópias das publicações e concorda com o revisoes.py', { skip: !BLOG && 'defina BLOG_DIR' }, async () => {
  const raiz = mkdtempSync(join(tmpdir(), 'meu-kit-reais-'));
  const script = join(raiz, '.claude/skills/revisar/revisoes.py');
  mkdirSync(join(script, '..'), { recursive: true });
  cpSync(join(REVISOES!, '.claude/skills/revisar/revisoes.py'), script);
  const reavaliar = (pasta: string) => execFileSync('python', ['-I', script, 'reavaliar', pasta], { encoding: 'utf8' });
  const total = { sugestoes: 0, abertas: 0, aplicadas: 0, recusadas: 0 };
  try {
    for (const pasta of readdirSync(join(REVISOES!, 'content/posts'))) {
      const origemJson = join(REVISOES!, 'content/posts', pasta, 'revisoes.json');
      if (!existsSync(origemJson) || !existsSync(join(BLOG!, 'content/posts', pasta, 'index.md'))) continue;
      const json = readFileSync(origemJson, 'utf8');
      const destino = join(raiz, 'content/posts', pasta);
      mkdirSync(destino, { recursive: true });
      const nota = join(destino, 'index.md');
      const revisoes = join(destino, 'revisoes.json');
      writeFileSync(nota, antesDasCorrecoes(pasta, json));
      writeFileSync(revisoes, json);

      const arquivos: Arquivos = {
        lerTexto: async () => readFileSync(nota, 'utf8'),
        editarTexto: async (esperado, e) => {
          assert.equal(readFileSync(nota, 'utf8'), esperado);
          writeFileSync(nota, esperado.slice(0, e.de) + e.texto + esperado.slice(e.ate));
          return true;
        },
        lerJson: async () => readFileSync(revisoes, 'utf8'),
        editarJson: async (fn) => writeFileSync(revisoes, fn(readFileSync(revisoes, 'utf8'))),
      };

      const texto = readFileSync(nota, 'utf8');
      const marcas = marcar(texto, lerRevisoes(json), await hashesDe(texto));
      total.sugestoes += lerRevisoes(json).sugestoes.length;
      total.abertas += abertas(texto, json);
      const aplicadas: string[] = [];
      for (const { sugestao } of marcas) {
        const antes = readFileSync(nota, 'utf8');
        const r = await aplicar(arquivos, sugestao, sugestao.sugestao);
        const depois = readFileSync(nota, 'utf8');
        if (!r.ok) {
          console.log(`  ${pasta} ${sugestao.id} não aplicada: ${r.motivo} (${sugestao.trecho} -> ${sugestao.sugestao})`);
          assert.equal(depois, antes);
          total.recusadas++;
          continue;
        }
        assert.equal(r.aviso, undefined);
        assert.ok(Math.abs(depois.length - antes.length) <= sugestao.sugestao.length + sugestao.trecho.length);
        aplicadas.push(sugestao.id);
        total.aplicadas++;
      }

      const situacoes = () => new Map(lerRevisoes(readFileSync(revisoes, 'utf8')).sugestoes.map((s) => [s.id, s.situacao]));
      const doPlugin = situacoes();
      const plano = planificar(readFileSync(nota, 'utf8'));
      reavaliar(pasta);
      for (const s of lerRevisoes(readFileSync(revisoes, 'utf8')).sugestoes) {
        assert.equal(situacaoDe(s, plano), s.situacao, `${pasta} ${s.id}: situação diferente da do revisoes.py`);
      }
      // o que o plugin gravou só pode diferir se uma correção posterior mexeu no mesmo trecho
      for (const id of aplicadas) assert.equal(doPlugin.get(id), situacoes().get(id), `${pasta} ${id}`);
    }
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
  console.log(`  total: ${JSON.stringify(total)}`);
  assert.ok(total.aplicadas > 0);
});
