import { App, Notice, Plugin, PluginSettingTab, Setting } from 'obsidian';
import { Gerenciador } from './core/gerenciador';
import { modulos } from './features';

interface Configuracao {
  modulos: Record<string, boolean>;
}

export default class MeuKit extends Plugin {
  private configuracao: Configuracao = { modulos: {} };
  private gerenciador = new Gerenciador<Plugin>(modulos, this);

  async onload() {
    this.configuracao = { modulos: {}, ...(await this.loadData()) };
    this.addSettingTab(new Aba(this.app, this));
    this.sincronizar();
  }

  onunload() {
    this.gerenciador.desligarTudo();
  }

  ligado(id: string): boolean {
    return this.configuracao.modulos[id] ?? true;
  }

  async alternarModulo(id: string, ligado: boolean) {
    this.configuracao.modulos[id] = ligado;
    this.sincronizar();
    await this.saveData(this.configuracao);
  }

  private sincronizar() {
    for (const erro of this.gerenciador.sincronizar(this.configuracao.modulos)) new Notice(`meu-kit: ${erro}`);
  }
}

class Aba extends PluginSettingTab {
  constructor(app: App, private kit: MeuKit) {
    super(app, kit);
  }

  display() {
    this.containerEl.empty();
    for (const m of modulos) {
      new Setting(this.containerEl)
        .setName(m.nome)
        .setDesc(m.descricao)
        .addToggle((t) => t.setValue(this.kit.ligado(m.id)).onChange((v) => this.kit.alternarModulo(m.id, v)));
    }
  }
}
