"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// main.ts
var main_exports = {};
__export(main_exports, {
  default: () => YamlMasterPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");
var YAML_MASTER_ICON = "yaml-master-icon";
var YAML_MASTER_ICON_SVG = '<path fill="currentColor" stroke="none" transform="scale(0.1953125)" d="M0 63.5h114.744L255.89 205.912L396.854 63.5H512l-383.215 385H14.58l184.334-185.014z"/>';
var VIEW_TYPE_YAML_MASTER = "yaml-master-view";
var YamlMasterView = class extends import_obsidian.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    __publicField(this, "plugin");
    __publicField(this, "selectedKey", null);
    __publicField(this, "selectedValue", null);
    __publicField(this, "selectedFiles", []);
    __publicField(this, "filesSection", null);
    __publicField(this, "splitMode", false);
    this.plugin = plugin;
  }
  getViewType() {
    return VIEW_TYPE_YAML_MASTER;
  }
  getDisplayText() {
    return "YAML Master";
  }
  getIcon() {
    return YAML_MASTER_ICON;
  }
  async onOpen() {
    await this.render();
    this.registerEvent(this.app.metadataCache.on("changed", () => this.render()));
    this.registerEvent(this.app.vault.on("delete", () => this.render()));
    this.registerEvent(this.app.vault.on("create", () => this.render()));
  }
  async onClose() {
    this.containerEl.empty();
  }
  showFiles(key, value, files) {
    this.selectedKey = key;
    this.selectedValue = value;
    this.selectedFiles = files;
    this.renderFilesSection();
  }
  /** Ouvre la note directement si un seul fichier correspond, sinon affiche la liste des liens. */
  openOrShowFiles(key, value, files) {
    if (files.length === 1) {
      this.app.workspace.openLinkText(files[0].path, "", false);
      return;
    }
    this.showFiles(key, value, files);
  }
  renderFilesSection() {
    const root = this.containerEl.children[1];
    let topContainer = root.querySelector(".yaml-top-container");
    if (!topContainer) {
      topContainer = root.createDiv("yaml-top-container");
      root.insertBefore(topContainer, root.firstChild);
    }
    topContainer.empty();
    if (!this.selectedKey || this.selectedFiles.length === 0) {
      topContainer.style.display = "none";
      return;
    }
    topContainer.style.display = "block";
    this.filesSection = topContainer.createDiv("yaml-files-section");
    const header = this.filesSection.createDiv("yaml-files-header");
    const headerTitle = this.selectedValue === "" ? this.selectedKey : `${this.selectedKey}: ${this.selectedValue === "(vide)" ? "\u2205 (vide)" : this.selectedValue}`;
    header.createEl("h4", { text: headerTitle });
    header.createDiv({ text: `${this.selectedFiles.length} fichier(s)`, cls: "yaml-files-count" });
    const closeBtn = header.createEl("button", { text: "\u2715", cls: "yaml-files-close" });
    closeBtn.addEventListener("click", () => {
      this.selectedKey = null;
      this.selectedValue = null;
      this.selectedFiles = [];
      topContainer.style.display = "none";
    });
    const list = this.filesSection.createDiv("yaml-files-list");
    for (const file of this.selectedFiles) {
      const item = list.createDiv("yaml-file-item");
      item.setText(file.basename);
      item.title = file.path;
      item.addEventListener("click", () => {
        this.app.workspace.openLinkText(file.path, "", false);
      });
    }
    setTimeout(() => {
      root.scrollTo({ top: 0, behavior: "smooth" });
    }, 50);
  }
  showValueContextMenu(e, key, fullValue, displayValue, keys) {
    const oldMenu = document.querySelector(".yaml-context-menu");
    if (oldMenu) oldMenu.remove();
    const menu = document.createElement("div");
    menu.className = "yaml-context-menu";
    menu.style.position = "fixed";
    menu.style.left = `${e.clientX}px`;
    menu.style.top = `${e.clientY}px`;
    menu.style.zIndex = "10000";
    const transferItem = document.createElement("div");
    transferItem.className = "yaml-context-item";
    transferItem.textContent = "\u{1F4E4} Transf\xE9rer vers une autre cl\xE9";
    transferItem.addEventListener("click", () => {
      menu.remove();
      const allKeys = keys.map((k) => k.key).filter((k) => k !== key);
      new TransferValueModal(this.app, this.plugin, key, fullValue, allKeys, () => this.render()).open();
    });
    const editItem = document.createElement("div");
    editItem.className = "yaml-context-item";
    editItem.textContent = "\u270F\uFE0F \xC9diter cette valeur";
    editItem.addEventListener("click", () => {
      menu.remove();
      new EditValueModal(this.app, this.plugin, key, fullValue, () => this.render()).open();
    });
    const deleteItem = document.createElement("div");
    deleteItem.className = "yaml-context-item yaml-context-danger";
    deleteItem.textContent = "\uFE0F Supprimer cette valeur";
    deleteItem.addEventListener("click", async () => {
      menu.remove();
      if (confirm(`Supprimer la valeur "${fullValue}" de la cl\xE9 "${key}" dans tous les fichiers ?`)) {
        await this.plugin.deleteValue(key, fullValue);
        new import_obsidian.Notice(`Valeur "${fullValue}" supprim\xE9e`);
        await this.render();
      }
    });
    menu.appendChild(transferItem);
    menu.appendChild(editItem);
    menu.appendChild(deleteItem);
    document.body.appendChild(menu);
    const closeMenu = (ev) => {
      if (!menu.contains(ev.target)) {
        menu.remove();
        document.removeEventListener("click", closeMenu);
      }
    };
    setTimeout(() => {
      document.addEventListener("click", closeMenu);
    }, 0);
  }
  async render() {
    const root = this.containerEl.children[1];
    root.empty();
    root.addClass("yaml-master-root");
    const stickyHeader = root.createDiv("yaml-master-sticky-header");
    const actions = stickyHeader.createDiv("yaml-master-actions");
    const addBtn = actions.createEl("button", { text: "+ Ajouter une cl\xE9", cls: "mod-cta" });
    addBtn.addEventListener("click", () => {
      new AddKeyModal(this.app, this.plugin, () => this.render()).open();
    });
    const switchBtn = actions.createEl("button", { text: this.splitMode ? " Listes enti\xE8res" : "\u{1F48A} Valeurs s\xE9par\xE9es", cls: "yaml-master-switch" });
    switchBtn.addEventListener("click", () => {
      this.splitMode = !this.splitMode;
      this.render();
    });
    const refreshBtn = actions.createEl("button", { text: "\u21BB Rafra\xEEchir" });
    refreshBtn.addEventListener("click", () => this.render());
    const keys = this.plugin.collectKeys();
    if (keys.length === 0) {
      root.createDiv("yaml-master-empty").setText("Aucune cl\xE9 YAML trouv\xE9e dans le coffre.");
      return;
    }
    const filtersBox = stickyHeader.createDiv("yaml-master-filters");
    const makeSearchField = (placeholder) => {
      const wrap = filtersBox.createDiv("yaml-master-search-wrap");
      const input = wrap.createEl("input", { type: "text", placeholder, cls: "yaml-master-search" });
      const clearBtn = wrap.createEl("button", { text: "\u2715", cls: "yaml-master-search-clear" });
      clearBtn.title = "Effacer ce champ";
      const syncClearBtn = () => clearBtn.toggleClass("is-visible", input.value !== "");
      clearBtn.addEventListener("click", () => {
        input.value = "";
        input.focus();
        syncClearBtn();
        refresh();
      });
      input.addEventListener("input", syncClearBtn);
      syncClearBtn();
      return input;
    };
    const searchInput = makeSearchField("Filtrer les cl\xE9s\u2026");
    const valueInput = makeSearchField("Filtrer les valeurs\u2026");
    const filterContainer = stickyHeader.createDiv("yaml-master-color-filters");
    const colors = ["rouge", "jaune", "vert", "bleu"];
    const activeFilters = this.plugin.getColorFilters();
    for (const color of colors) {
      const label = filterContainer.createEl("label", {
        cls: `yaml-color-filter yaml-color-filter-${color} ${activeFilters.includes(color) ? "active" : ""}`
      });
      label.title = color.charAt(0).toUpperCase() + color.slice(1);
      const input = label.createEl("input", { type: "checkbox" });
      input.checked = activeFilters.includes(color);
      input.addEventListener("change", async (e) => {
        const target = e.target;
        await this.plugin.toggleColorFilter(color, target.checked);
        await this.render();
      });
    }
    const livePanel = stickyHeader.createDiv("yaml-master-live-results is-hidden");
    const list = root.createDiv("yaml-master-list");
    const renderList = (filter) => {
      list.empty();
      const f = filter.trim().toLowerCase();
      const currentFilters = this.plugin.getColorFilters();
      const filtered = keys.filter((k) => {
        if (!k.key.toLowerCase().includes(f)) return false;
        if (currentFilters.length > 0) {
          const keyStatuses = this.plugin.getKeyStatuses(k.key);
          const hasMatchingColor = currentFilters.some((c) => keyStatuses.includes(c));
          if (!hasMatchingColor) return false;
        }
        return true;
      });
      for (const info of filtered) {
        const item = list.createDiv("yaml-master-item");
        const header = item.createDiv("yaml-master-item-header");
        const isCollapsed = this.plugin.isKeyCollapsed(info.key);
        const chevron = header.createSpan({
          text: isCollapsed ? "\u25B6" : "\u25BC",
          cls: "yaml-master-chevron"
        });
        chevron.addEventListener("click", async () => {
          await this.plugin.toggleKeyCollapse(info.key);
          await this.render();
        });
        header.createSpan({ text: info.key, cls: "yaml-master-key" });
        const indicators = header.createDiv("yaml-master-indicators");
        const currentStatuses = this.plugin.getKeyStatuses(info.key);
        for (const color of colors) {
          const checkbox = indicators.createEl("label", { cls: `yaml-master-indicator yaml-master-indicator-${color} ${currentStatuses.includes(color) ? "active" : ""}` });
          checkbox.title = color.charAt(0).toUpperCase() + color.slice(1);
          const input = checkbox.createEl("input", { type: "checkbox", attr: { "data-color": color, "data-key": info.key } });
          input.checked = currentStatuses.includes(color);
          input.addEventListener("change", async (e) => {
            const target = e.target;
            await this.plugin.toggleKeyStatus(info.key, color, target.checked);
            await this.render();
          });
        }
        header.createSpan({ text: `${info.files.length} fichier(s)`, cls: "yaml-master-count" });
        const deleteBtn = header.createEl("button", { text: "\u2715", cls: "yaml-master-delete" });
        deleteBtn.title = `Supprimer la cl\xE9 "${info.key}" de tous les fichiers`;
        deleteBtn.addEventListener("click", async () => {
          if (confirm(`Supprimer la cl\xE9 "${info.key}" de ${info.files.length} fichier(s) ?`)) {
            await this.plugin.deleteKey(info.key);
            new import_obsidian.Notice(`Cl\xE9 "${info.key}" supprim\xE9e`);
            await this.render();
          }
        });
        if (!isCollapsed) {
          const valuesBox = item.createDiv("yaml-master-values");
          const entries = Array.from(info.values.entries());
          if (this.splitMode) {
            let splitValues = /* @__PURE__ */ new Map();
            for (const [val, count] of entries) {
              if (val !== "(vide)" && val.includes(",")) {
                const parts = val.split(",").map((s) => s.trim()).filter((s) => s);
                for (const part of parts) {
                  if (!splitValues.has(part)) splitValues.set(part, { count: 0, fullValues: [] });
                  const data = splitValues.get(part);
                  data.count += count;
                  if (!data.fullValues.includes(val)) data.fullValues.push(val);
                }
              } else {
                if (!splitValues.has(val)) splitValues.set(val, { count: 0, fullValues: [] });
                const data = splitValues.get(val);
                data.count += count;
                if (!data.fullValues.includes(val)) data.fullValues.push(val);
              }
            }
            const sortedSplitValues = Array.from(splitValues.entries()).sort((a, b) => a[0].localeCompare(b[0]));
            for (const [splitVal, data] of sortedSplitValues) {
              const chip = valuesBox.createSpan({ text: `${splitVal} (${data.count})`, cls: "yaml-master-value-chip yaml-master-value-split" });
              chip.title = `Clic gauche : voir les fichiers
Clic droit : g\xE9rer cette valeur`;
              chip.addEventListener("click", (e) => {
                e.stopPropagation();
                const files = info.files.filter((f2) => {
                  const cache = this.app.metadataCache.getFileCache(f2);
                  const fm = cache == null ? void 0 : cache.frontmatter;
                  if (!fm || fm[info.key] === void 0) return false;
                  return this.plugin.stringify(fm[info.key]).includes(splitVal);
                });
                this.showFiles(info.key, splitVal, files);
              });
              chip.addEventListener("contextmenu", (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.showValueContextMenu(e, info.key, data.fullValues[0], splitVal, keys);
              });
            }
          } else {
            const sortedEntries = entries.sort((a, b) => a[0].localeCompare(b[0]));
            for (const [val, n] of sortedEntries) {
              const chip = valuesBox.createSpan({ text: val === "(vide)" ? "\u2205 (vide)" : `${val} (${n})`, cls: `yaml-master-value-chip ${val === "(vide)" ? "yaml-master-value-empty" : ""}` });
              chip.title = `Clic gauche : voir les fichiers
Clic droit : g\xE9rer cette valeur`;
              chip.addEventListener("click", (e) => {
                e.stopPropagation();
                this.showFiles(info.key, val, info.filesByValue.get(val) || []);
              });
              chip.addEventListener("contextmenu", (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.showValueContextMenu(e, info.key, val, val, keys);
              });
            }
          }
        }
      }
    };
    const renderLive = (keyFilter, valueFilter) => {
      livePanel.empty();
      livePanel.addClass("is-hidden");
      const kf = keyFilter.trim().toLowerCase();
      const vf = valueFilter.trim().toLowerCase();
      if (kf === "" && vf === "") return;
      livePanel.removeClass("is-hidden");
      if (kf !== "") {
        const colorFilters = this.plugin.getColorFilters();
        for (const info of keys) {
          if (!info.key.toLowerCase().includes(kf)) continue;
          if (colorFilters.length > 0) {
            const statuses = this.plugin.getKeyStatuses(info.key);
            if (!colorFilters.some((c) => statuses.includes(c))) continue;
          }
          const row = livePanel.createDiv("yaml-master-live-row");
          row.createSpan({ text: info.key, cls: "yaml-master-live-key" });
          row.createSpan({ text: `${info.files.length} fichier(s)`, cls: "yaml-master-live-count" });
          row.addEventListener("click", () => {
            this.openOrShowFiles(info.key, "", info.files);
          });
        }
      }
      if (vf !== "") {
        for (const info of keys) {
          const entries = Array.from(info.values.entries()).sort((a, b) => a[0].localeCompare(b[0]));
          for (const [val, n] of entries) {
            if (!val.toLowerCase().includes(vf)) continue;
            const row = livePanel.createDiv("yaml-master-live-row");
            row.createSpan({ text: val === "(vide)" ? "\u2205 (vide)" : val, cls: "yaml-master-live-value" });
            row.createSpan({ text: `${info.key} (${n})`, cls: "yaml-master-live-count" });
            row.addEventListener("click", () => {
              this.openOrShowFiles(info.key, val, info.filesByValue.get(val) || []);
            });
          }
        }
      }
      if (livePanel.childElementCount === 0) {
        livePanel.createDiv({ text: "Aucun r\xE9sultat.", cls: "yaml-master-live-empty" });
      }
    };
    renderList("");
    renderLive("", "");
    const refresh = () => {
      renderList(searchInput.value);
      renderLive(searchInput.value, valueInput.value);
    };
    searchInput.addEventListener("input", refresh);
    valueInput.addEventListener("input", refresh);
    if (this.selectedKey) {
      setTimeout(() => this.renderFilesSection(), 0);
    }
  }
};
var AddKeyModal = class extends import_obsidian.Modal {
  constructor(app, plugin, onDone) {
    super(app);
    __publicField(this, "plugin");
    __publicField(this, "onDone");
    __publicField(this, "keyName", "");
    __publicField(this, "defaultValue", "");
    __publicField(this, "applyToAll", true);
    this.plugin = plugin;
    this.onDone = onDone;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h3", { text: "Ajouter une cl\xE9 YAML" });
    new import_obsidian.Setting(contentEl).setName("Nom de la cl\xE9").addText((t) => t.setPlaceholder("ex : tags").onChange((v) => this.keyName = v));
    new import_obsidian.Setting(contentEl).setName("Valeur par d\xE9faut").setDesc("Laisse vide pour ne d\xE9finir aucune valeur").addText((t) => t.setPlaceholder("ex : id\xE9e").onChange((v) => this.defaultValue = v));
    new import_obsidian.Setting(contentEl).setName("Appliquer \xE0 tous les fichiers du coffre").setDesc("Si d\xE9sactiv\xE9, la cl\xE9 est ajout\xE9e uniquement au fichier actif").addToggle((t) => t.setValue(this.applyToAll).onChange((v) => this.applyToAll = v));
    new import_obsidian.Setting(contentEl).addButton((btn) => btn.setButtonText("Ajouter").setCta().onClick(async () => {
      if (!this.keyName.trim()) {
        new import_obsidian.Notice("Le nom de la cl\xE9 est obligatoire");
        return;
      }
      await this.plugin.addKey(this.keyName.trim(), this.defaultValue, this.applyToAll);
      new import_obsidian.Notice(`Cl\xE9 "${this.keyName}" ajout\xE9e`);
      this.close();
      this.onDone();
    }));
  }
  onClose() {
    this.contentEl.empty();
  }
};
var TransferValueModal = class extends import_obsidian.Modal {
  constructor(app, plugin, sourceKey, value, availableKeys, onDone) {
    super(app);
    __publicField(this, "plugin");
    __publicField(this, "sourceKey");
    __publicField(this, "value");
    __publicField(this, "availableKeys");
    __publicField(this, "onDone");
    __publicField(this, "targetKey", "");
    this.plugin = plugin;
    this.sourceKey = sourceKey;
    this.value = value;
    this.availableKeys = availableKeys;
    this.onDone = onDone;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h3", { text: "Transf\xE9rer la valeur" });
    contentEl.createDiv({ text: `Cl\xE9 source : "${this.sourceKey}"
Valeur : "${this.value === "(vide)" ? "\u2205 (vide)" : this.value}"`, cls: "yaml-transfer-info" });
    new import_obsidian.Setting(contentEl).setName("Cl\xE9 de destination").setDesc("Choisissez une cl\xE9 existante").addDropdown((dropdown) => {
      if (this.availableKeys.length === 0) {
        dropdown.addOption("", "Aucune autre cl\xE9 disponible");
        dropdown.setDisabled(true);
      } else {
        dropdown.addOption("", "S\xE9lectionner...");
        for (const key of this.availableKeys) dropdown.addOption(key, key);
        dropdown.onChange((value) => {
          this.targetKey = value;
        });
      }
    });
    new import_obsidian.Setting(contentEl).setDesc("La valeur sera d\xE9plac\xE9e vers la nouvelle cl\xE9 (supprim\xE9e de l'ancienne)").setClass("yaml-transfer-hint");
    new import_obsidian.Setting(contentEl).addButton((btn) => btn.setButtonText("Transf\xE9rer").setCta().onClick(async () => {
      if (!this.targetKey) {
        new import_obsidian.Notice("Veuillez s\xE9lectionner une cl\xE9 de destination");
        return;
      }
      await this.plugin.transferValue(this.sourceKey, this.targetKey, this.value);
      new import_obsidian.Notice(`Valeur transf\xE9r\xE9e vers "${this.targetKey}"`);
      this.close();
      this.onDone();
    }));
  }
  onClose() {
    this.contentEl.empty();
  }
};
var EditValueModal = class extends import_obsidian.Modal {
  constructor(app, plugin, key, oldValue, onDone) {
    super(app);
    __publicField(this, "plugin");
    __publicField(this, "key");
    __publicField(this, "oldValue");
    __publicField(this, "onDone");
    __publicField(this, "newValue", "");
    this.plugin = plugin;
    this.key = key;
    this.oldValue = oldValue;
    this.onDone = onDone;
    this.newValue = oldValue === "(vide)" ? "" : oldValue;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h3", { text: `\xC9diter la valeur de "${this.key}"` });
    new import_obsidian.Setting(contentEl).setName("Nouvelle valeur").addText((t) => t.setValue(this.newValue).onChange((v) => this.newValue = v));
    new import_obsidian.Setting(contentEl).addButton((btn) => btn.setButtonText("Appliquer").setCta().onClick(async () => {
      await this.plugin.updateValue(this.key, this.oldValue, this.newValue);
      new import_obsidian.Notice(`Valeur mise \xE0 jour`);
      this.close();
      this.onDone();
    }));
  }
  onClose() {
    this.contentEl.empty();
  }
};
var YamlMasterPlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    __publicField(this, "data", { keyStatuses: {}, collapsedKeys: [], colorFilters: [] });
  }
  async onload() {
    this.data = Object.assign({ keyStatuses: {}, collapsedKeys: [], colorFilters: [] }, await this.loadData());
    this.registerView(VIEW_TYPE_YAML_MASTER, (leaf) => new YamlMasterView(leaf, this));
    (0, import_obsidian.addIcon)(YAML_MASTER_ICON, YAML_MASTER_ICON_SVG);
    this.addRibbonIcon(YAML_MASTER_ICON, "Ouvrir YAML Master", () => {
      this.activateView();
    });
    this.addCommand({ id: "open-yaml-master", name: "Ouvrir YAML Master", callback: () => this.activateView() });
    this.app.workspace.onLayoutReady(() => this.activateView());
  }
  async activateView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE_YAML_MASTER)[0];
    if (!leaf) {
      const rightLeaf = workspace.getRightLeaf(false);
      if (rightLeaf) {
        await rightLeaf.setViewState({ type: VIEW_TYPE_YAML_MASTER, active: true });
        leaf = rightLeaf;
      }
    }
    if (leaf) workspace.revealLeaf(leaf);
  }
  onunload() {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_YAML_MASTER);
  }
  getKeyStatuses(key) {
    return this.data.keyStatuses[key] || [];
  }
  async toggleKeyStatus(key, color, enabled) {
    if (!this.data.keyStatuses[key]) this.data.keyStatuses[key] = [];
    const statuses = this.data.keyStatuses[key];
    if (enabled) {
      if (!statuses.includes(color)) statuses.push(color);
    } else {
      const index = statuses.indexOf(color);
      if (index > -1) statuses.splice(index, 1);
    }
    await this.saveData(this.data);
  }
  isKeyCollapsed(key) {
    var _a;
    return ((_a = this.data.collapsedKeys) == null ? void 0 : _a.includes(key)) || false;
  }
  async toggleKeyCollapse(key) {
    if (!this.data.collapsedKeys) this.data.collapsedKeys = [];
    const idx = this.data.collapsedKeys.indexOf(key);
    if (idx > -1) this.data.collapsedKeys.splice(idx, 1);
    else this.data.collapsedKeys.push(key);
    await this.saveData(this.data);
  }
  getColorFilters() {
    return this.data.colorFilters || [];
  }
  async toggleColorFilter(color, enabled) {
    if (!this.data.colorFilters) this.data.colorFilters = [];
    const filters = this.data.colorFilters;
    if (enabled) {
      if (!filters.includes(color)) filters.push(color);
    } else {
      const idx = filters.indexOf(color);
      if (idx > -1) filters.splice(idx, 1);
    }
    await this.saveData(this.data);
  }
  collectKeys() {
    var _a;
    const map = /* @__PURE__ */ new Map();
    const files = this.app.vault.getMarkdownFiles();
    for (const file of files) {
      const cache = this.app.metadataCache.getFileCache(file);
      const fm = cache == null ? void 0 : cache.frontmatter;
      if (!fm) continue;
      for (const [k, v] of Object.entries(fm)) {
        if (k === "position") continue;
        if (!map.has(k)) map.set(k, { key: k, values: /* @__PURE__ */ new Map(), files: [], filesByValue: /* @__PURE__ */ new Map() });
        const info = map.get(k);
        info.files.push(file);
        const strVal = this.stringify(v);
        info.values.set(strVal, ((_a = info.values.get(strVal)) != null ? _a : 0) + 1);
        if (!info.filesByValue.has(strVal)) info.filesByValue.set(strVal, []);
        info.filesByValue.get(strVal).push(file);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
  }
  stringify(v) {
    if (v === null || v === void 0) return "(vide)";
    if (v === "") return "(vide)";
    if (Array.isArray(v)) {
      if (v.length === 0) return "(vide)";
      return v.join(", ");
    }
    if (typeof v === "object") {
      const str = JSON.stringify(v);
      if (str === "{}" || str === "[]") return "(vide)";
      return str;
    }
    return String(v);
  }
  async addKey(key, defaultValue, applyToAll) {
    const files = applyToAll ? this.app.vault.getMarkdownFiles() : this.app.workspace.getActiveFile() ? [this.app.workspace.getActiveFile()] : [];
    for (const file of files) {
      try {
        await this.app.fileManager.processFrontMatter(file, (fm) => {
          if (fm[key] === void 0) {
            if (defaultValue === "") fm[key] = "";
            else if (/^-?\d+$/.test(defaultValue)) fm[key] = parseInt(defaultValue, 10);
            else if (/^(true|false)$/i.test(defaultValue)) fm[key] = defaultValue.toLowerCase() === "true";
            else fm[key] = defaultValue;
          }
        });
      } catch (e) {
        console.warn(`Erreur sur ${file.path}:`, e);
      }
    }
  }
  async deleteKey(key) {
    const files = this.app.vault.getMarkdownFiles();
    let modifiedCount = 0;
    for (const file of files) {
      try {
        const cache = this.app.metadataCache.getFileCache(file);
        const fm = cache == null ? void 0 : cache.frontmatter;
        if (!fm || fm[key] === void 0) continue;
        const content = await this.app.vault.read(file);
        const lines = content.split("\n");
        const keyPattern = new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*:`, "i");
        const newLines = lines.filter((line) => !keyPattern.test(line.trim()));
        if (newLines.length !== lines.length) {
          await this.app.vault.modify(file, newLines.join("\n"));
          modifiedCount++;
        }
      } catch (e) {
        console.warn(`Erreur sur ${file.path}:`, e);
      }
    }
    if (modifiedCount > 0) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      this.app.metadataCache.trigger("changed");
      new import_obsidian.Notice(`${modifiedCount} fichier(s) modifi\xE9(s), cl\xE9 "${key}" supprim\xE9e`);
    }
  }
  async deleteValue(key, value) {
    const files = this.app.vault.getMarkdownFiles();
    let modifiedCount = 0;
    for (const file of files) {
      try {
        const cache = this.app.metadataCache.getFileCache(file);
        const fm = cache == null ? void 0 : cache.frontmatter;
        if (!fm || fm[key] === void 0) continue;
        const currentVal = this.stringify(fm[key]);
        if (currentVal !== value) continue;
        const content = await this.app.vault.read(file);
        const lines = content.split("\n");
        const keyPattern = new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*:`, "i");
        const newLines = lines.filter((line) => !keyPattern.test(line.trim()));
        if (newLines.length !== lines.length) {
          await this.app.vault.modify(file, newLines.join("\n"));
          modifiedCount++;
        }
      } catch (e) {
        console.warn(`Erreur sur ${file.path}:`, e);
      }
    }
    if (modifiedCount > 0) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      this.app.metadataCache.trigger("changed");
      new import_obsidian.Notice(`${modifiedCount} fichier(s) modifi\xE9(s), valeur supprim\xE9e`);
    }
  }
  async updateValue(key, oldValue, newValue) {
    for (const file of this.app.vault.getMarkdownFiles()) {
      try {
        await this.app.fileManager.processFrontMatter(file, (fm) => {
          if (fm[key] !== void 0 && this.stringify(fm[key]) === oldValue) {
            if (newValue === "") fm[key] = "";
            else if (/^-?\d+$/.test(newValue)) fm[key] = parseInt(newValue, 10);
            else if (/^(true|false)$/i.test(newValue)) fm[key] = newValue.toLowerCase() === "true";
            else fm[key] = newValue;
          }
        });
      } catch (e) {
        console.warn(`Erreur sur ${file.path}:`, e);
      }
    }
  }
  async transferValue(sourceKey, targetKey, value) {
    for (const file of this.app.vault.getMarkdownFiles()) {
      try {
        await this.app.fileManager.processFrontMatter(file, (fm) => {
          if (fm[sourceKey] !== void 0 && this.stringify(fm[sourceKey]) === value) {
            let finalValue = value;
            if (targetKey.toLowerCase() === "tags" && finalValue !== "(vide)" && finalValue !== "") {
              finalValue = finalValue.replace(/ /g, "-");
            }
            const targetIsTags = targetKey.toLowerCase() === "tags";
            if (fm[targetKey] === void 0) {
              if (finalValue === "" || finalValue === "(vide)") fm[targetKey] = "";
              else if (targetIsTags) fm[targetKey] = [finalValue];
              else if (/^-?\d+$/.test(finalValue)) fm[targetKey] = parseInt(finalValue, 10);
              else if (/^(true|false)$/i.test(finalValue)) fm[targetKey] = finalValue.toLowerCase() === "true";
              else fm[targetKey] = finalValue;
            } else {
              if (Array.isArray(fm[targetKey])) {
                if (!fm[targetKey].includes(finalValue) && finalValue !== "" && finalValue !== "(vide)") fm[targetKey].push(finalValue);
              } else if (targetIsTags) {
                const existingVal = String(fm[targetKey]);
                const newArray = [];
                if (existingVal && existingVal !== "") newArray.push(existingVal);
                if (!newArray.includes(finalValue) && finalValue !== "" && finalValue !== "(vide)") newArray.push(finalValue);
                fm[targetKey] = newArray;
              } else {
                if (finalValue === "") fm[targetKey] = "";
                else if (/^-?\d+$/.test(finalValue)) fm[targetKey] = parseInt(finalValue, 10);
                else if (/^(true|false)$/i.test(finalValue)) fm[targetKey] = finalValue.toLowerCase() === "true";
                else fm[targetKey] = finalValue;
              }
            }
            delete fm[sourceKey];
          }
        });
      } catch (e) {
        console.warn(`Erreur sur ${file.path}:`, e);
      }
    }
  }
};
