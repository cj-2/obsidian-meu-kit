/**
 * Publicações reais, sempre em CÓPIA numa pasta temporária (o blog só é lido).
 * BLOG_DIR: o repositório do blog, com o revisoes.py que serve de referência.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { aceitar, descartar, reabrir, type Arquivos } from '../../src/features/revisoes/acoes';
import { lerRevisoes, marcar, ocorrencias, type Sugestao } from '../../src/features/revisoes/sugestoes';
import { normalizar, planificar } from '../../src/features/revisoes/texto';

const BLOG = process.env.BLOG_DIR;
const comLF = (t: string) => t.replace(/\r\n/g, '\n');
const git = (...args: string[]) => execFileSync('git', ['-C', BLOG!, ...args], { encoding: 'utf8', maxBuffer: 1 << 26 });
const noTexto = (texto: string, s: Sugestao) => ocorrencias(planificar(texto).texto, normalizar(s.trecho)).length > 0;
const reabertas = (json: string) => json.replace(/"status": "[a-z_]+"/g, '"status": "aberta"').replace(/"status_em": "[0-9-]+"/g, '"status_em": null');

/** A versão antiga do post em que mais trechos existem. */
function antesDasCorrecoes(pasta: string, sugestoes: Sugestao[]): string {
  const caminho = `content/posts/${pasta}/index.md`;
  let melhor = readFileSync(join(BLOG!, caminho), 'utf8');
  let quantos = sugestoes.filter((s) => noTexto(melhor, s)).length;
  for (const h of git('log', '--all', '--format=%h', '--', caminho).split('\n').filter(Boolean)) {
    try {
      const v = git('show', `${h}:${caminho}`);
      const n = sugestoes.filter((s) => noTexto(v, s)).length;
      if (n > quantos) [melhor, quantos] = [v, n];
    } catch {
      // apagado naquele commit
    }
  }
  return melhor;
}

test('cópias das publicações: mesmos trechos que o revisoes.py e só status/status_em mudam', { skip: !BLOG && 'defina BLOG_DIR' }, async () => {
  const raiz = mkdtempSync(join(tmpdir(), 'meu-kit-reais-'));
  const script = join(raiz, '.claude/skills/revisar/revisoes.py');
  mkdirSync(join(script, '..'), { recursive: true });
  cpSync(join(BLOG!, '.claude/skills/revisar/revisoes.py'), script);
  const python = (...args: string[]) => JSON.parse(execFileSync('python', ['-I', '-X', 'utf8', script, ...args], { encoding: 'utf8' }));
  try {
    for (const fase of ['como está hoje', 'texto antigo, tudo reaberto']) {
      const total = { sugestoes: 0, marcadas: 0, aceitas: 0, confirmadas: 0, bloqueadas: 0 };
      for (const pasta of readdirSync(join(BLOG!, 'content/posts'))) {
        const origem = join(BLOG!, 'content/posts', pasta);
        if (!existsSync(join(origem, 'revisoes.json'))) continue;
        const destino = join(raiz, 'content/posts', pasta);
        mkdirSync(destino, { recursive: true });
        const nota = join(destino, 'index.md');
        const revisoes = join(destino, 'revisoes.json');
        const antiga = fase !== 'como está hoje';
        const jsonOriginal = readFileSync(join(origem, 'revisoes.json'), 'utf8');
        const json = antiga ? reabertas(jsonOriginal) : jsonOriginal;
        const { sugestoes } = lerRevisoes(json);
        writeFileSync(nota, antiga ? antesDasCorrecoes(pasta, sugestoes) : readFileSync(join(origem, 'index.md'), 'utf8'));
        writeFileSync(revisoes, json);

        const lerTexto = () => comLF(readFileSync(nota, 'utf8'));
        for (const s of python('anteriores', pasta) as { id: string; ainda_no_texto: boolean }[]) {
          assert.equal(noTexto(lerTexto(), sugestoes.find((x) => x.id === s.id)!), s.ainda_no_texto, `${pasta} ${s.id}: achado diferente do revisoes.py`);
        }

        const arquivos: Arquivos = {
          lerTexto: async () => lerTexto(),
          trocar: async (esperado, e) => {
            assert.equal(lerTexto(), esperado);
            writeFileSync(nota, esperado.slice(0, e.de) + e.texto + esperado.slice(e.ate));
            return true;
          },
          lerJson: async () => readFileSync(revisoes, 'utf8'),
          editarJson: async (fn) => writeFileSync(revisoes, fn(readFileSync(revisoes, 'utf8'))),
        };

        const marcas = marcar(lerTexto(), { sugestoes });
        total.sugestoes += sugestoes.length;
        total.marcadas += marcas.length;
        const primeira = marcas.find((m) => !m.bloqueio);
        if (primeira) {
          assert.equal((await descartar(arquivos, primeira.sugestao)).ok, true);
          assert.equal((await reabrir(arquivos, primeira.sugestao)).ok, true);
          assert.equal(readFileSync(revisoes, 'utf8'), json, `${pasta}: descartar e reabrir deveria devolver o mesmo arquivo`);
        }

        let aceitas = 0;
        for (const { sugestao } of marcas) {
          const antes = lerTexto();
          const r = await aceitar(arquivos, sugestao, async (c) => {
            console.log(`  confirmação ${pasta} ${sugestao.id}: ${c.motivo}\n    ${c.antes}\n    ${c.depois}`);
            total.confirmadas++;
            return true;
          });
          if (!r.ok) {
            console.log(`  ${pasta} ${sugestao.id} não aceita: ${r.motivo}`);
            assert.equal(lerTexto(), antes);
            total.bloqueadas++;
            continue;
          }
          assert.equal(r.aviso, undefined);
          aceitas++;
        }
        total.aceitas += aceitas;

        const depois = readFileSync(revisoes, 'utf8').split('\n');
        const antes = json.split('\n');
        assert.equal(depois.length, antes.length);
        const mudadas = depois.filter((linha, i) => linha !== antes[i]);
        assert.ok(mudadas.every((l) => /^\s*"status(_em)?": /.test(l)), `${pasta}: ${mudadas.join(' | ')}`);
        assert.equal(mudadas.length, aceitas * 2);

        const abertas = lerRevisoes(depois.join('\n')).sugestoes.filter((s) => s.status === 'aberta').length;
        assert.equal(python('reavaliar', pasta).a_corrigir, abertas);
      }
      console.log(`  ${fase}: ${JSON.stringify(total)}`);
      assert.ok(total.aceitas > 0);
    }
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});
