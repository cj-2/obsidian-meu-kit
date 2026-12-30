import { test } from 'node:test';
import assert from 'node:assert/strict';
import { acharCarrosseis, caminhoNoVault, naSecao } from '../src/features/carrossel/blocos';

const bloco = `{{< carrossel titulo="Agenda de 2021." >}}
![Agenda](./img/agenda.jpg "Minha agenda, já castigada.")
![30 de Abril](img/30-abril.jpg)
{{< /carrossel >}}`;

test('lê título, imagens, legendas e onde o bloco está', () => {
  const md = `antes\n\n${bloco}\n\ndepois`;
  const [c] = acharCarrosseis(md);
  assert.equal(c.titulo, 'Agenda de 2021.');
  assert.equal(md.slice(c.de, c.ate), bloco);
  assert.deepEqual([c.linhaDe, c.linhaAte, c.fechado, c.limpo], [2, 5, true, true]);
  assert.deepEqual(c.imagens, [
    { alt: 'Agenda', caminho: './img/agenda.jpg', legenda: 'Minha agenda, já castigada.' },
    { alt: '30 de Abril', caminho: 'img/30-abril.jpg', legenda: undefined },
  ]);
});

test('tira o sufixo de estilo do blog, decodifica o caminho e aceita linhas em branco e título ausente', () => {
  const [c] = acharCarrosseis('{{< carrossel >}}\n\n![a](<./img/minha foto.png> "x \\"y\\"")\n\n![b](./img/g%C3%AA.png#original)\n\n{{< /carrossel >}}');
  assert.equal(c.titulo, '');
  assert.equal(c.limpo, true);
  assert.deepEqual(c.imagens.map((i) => [i.caminho, i.legenda]), [['./img/minha foto.png', 'x "y"'], ['./img/gê.png', undefined]]);
});

test('vários carrosséis; sem fechamento não engole o resto', () => {
  const lista = acharCarrosseis(`{{< carrossel titulo="um" >}}\n![a](a.png)\n\ntexto\n${bloco}\n{{< carrossel titulo="três" >}}\n![c](c.png)`);
  assert.deepEqual(lista.map((c) => [c.titulo, c.fechado, c.linhaDe, c.linhaAte]), [
    ['um', false, 0, 0],
    ['Agenda de 2021.', true, 4, 7],
    ['três', false, 8, 8],
  ]);
});

test('ignora cerca de código, front matter e o shortcode escapado', () => {
  assert.deepEqual(acharCarrosseis(`---\nx: 1\n---\n\`\`\`\n${bloco}\n\`\`\`\n{{</* carrossel */>}}`), []);
});

test('texto além das imagens deixa o bloco "não limpo": o fonte não pode ser escondido', () => {
  const [c] = acharCarrosseis('{{< carrossel >}}\n![a](a.png)\nfui na loja\n{{< /carrossel >}}');
  assert.equal(c.limpo, false);
});

test('o caminho da imagem é relativo à pasta da nota', () => {
  assert.equal(caminhoNoVault('posts/a/index.md', './img/x.png'), 'posts/a/img/x.png');
  assert.equal(caminhoNoVault('posts/a/index.md', '../b/x.png'), 'posts/b/x.png');
  assert.equal(caminhoNoVault('index.md', 'x.png'), 'x.png');
});

test('o que cada seção do modo de leitura faz', () => {
  const md = `${bloco.replace('\n![30', '\n\n![30')}\n\nfim`; // bloco em duas seções: linhas 0-1 e 3-4
  const lista = acharCarrosseis(md);
  const ver = (lineStart: number, lineEnd: number, texto = md) => {
    const r = naSecao(texto, acharCarrosseis(texto), { lineStart, lineEnd });
    return [r.abrem.map((c) => c.linhaDe), r.esconder];
  };
  assert.equal(lista.length, 1);
  assert.deepEqual(ver(0, 1), [[0], true]);
  assert.deepEqual(ver(3, 4), [[], true]);
  assert.deepEqual(ver(6, 6), [[], false]);
  // colado num parágrafo: nada é escondido
  assert.deepEqual(ver(0, 4, `oi\n${bloco}`), [[1], false]);
  // com texto dentro: nada é escondido
  assert.deepEqual(ver(0, 2, '{{< carrossel >}}\n![a](a.png) oi\n{{< /carrossel >}}'), [[0], false]);
});
