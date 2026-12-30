# Plano

- `blocos.ts` (puro): acha os blocos, as imagens e decide o que a seção do modo de leitura faz.
- `vista.ts` (DOM): o carrossel, com a mesma estrutura do blog.
- `editor.ts` (CodeMirror): `StateField` com as decorações de bloco.
- `index.ts`: resolve as imagens no vault, post processor, eventos, ligar e desligar.
- `revisoes/leitura.ts` ignora o que está dentro do carrossel ao procurar o trecho.
- Versão 0.6.0.
