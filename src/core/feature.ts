/** Uma funcionalidade do kit. `ativar` registra tudo e devolve a função que desfaz. */
export interface Modulo<Host> {
  id: string;
  nome: string;
  descricao: string;
  ativar(host: Host): () => void;
}
