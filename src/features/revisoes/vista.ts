import { ItemView, Modal, type App, type WorkspaceLeaf } from 'obsidian';
import type { Confirmacao } from './edicao';
import { montarConfirmacao } from './popover';

export const TIPO_DO_PAINEL = 'meu-kit-revisoes';

export class VistaDoPainel extends ItemView {
  constructor(leaf: WorkspaceLeaf, private desenhar: (vista: VistaDoPainel) => Promise<void>) {
    super(leaf);
  }

  getViewType() {
    return TIPO_DO_PAINEL;
  }

  getDisplayText() {
    return 'Revisões';
  }

  getIcon() {
    return 'spell-check';
  }

  async onOpen() {
    await this.desenhar(this);
  }
}

class JanelaDeConfirmacao extends Modal {
  private resposta = false;

  constructor(app: App, private pedido: Confirmacao, private responder: (sim: boolean) => void) {
    super(app);
  }

  onOpen() {
    this.contentEl.appendChild(
      montarConfirmacao(this.contentEl.ownerDocument, this.pedido, (sim) => {
        this.resposta = sim;
        this.close();
      }),
    );
  }

  // fechar pelo Esc ou pelo X conta como não
  onClose() {
    this.contentEl.textContent = '';
    this.responder(this.resposta);
  }
}

export const perguntar = (app: App, pedido: Confirmacao) =>
  new Promise<boolean>((responder) => new JanelaDeConfirmacao(app, pedido, responder).open());
