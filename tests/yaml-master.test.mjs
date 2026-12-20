import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";

const rootDir = path.resolve(import.meta.dirname, "..");
const bundlePath = path.join(rootDir, "main.js");

function createMockObsidian() {
  class Plugin {
    constructor(app, manifest) {
      this.app = app;
      this.manifest = manifest;
      this._data = null;
    }
    async loadData() {
      return this._data;
    }
    async saveData(data) {
      this._data = structuredClone(data);
    }
    registerView() {}
    addRibbonIcon() {}
    addCommand() {}
  }
  class ItemView {
    constructor(leaf) {
      this.leaf = leaf;
    }
  }
  class Modal {
    constructor(app) {
      this.app = app;
    }
  }
  class Setting {}
  class Notice {
    static messages = [];
    constructor(message) {
      Notice.messages.push(message);
    }
  }
  return {
    App: class {},
    Plugin,
    ItemView,
    WorkspaceLeaf: class {},
    Modal,
    Setting,
    TFile: class {},
    Notice,
    addIcon: () => {},
  };
}

function loadPluginClass() {
  const code = fs.readFileSync(bundlePath, "utf8");
  const mockObsidian = createMockObsidian();
  const realRequire = createRequire(import.meta.url);

  const module = { exports: {} };
  const sandbox = {
    module,
    exports: module.exports,
    require: (id) => (id === "obsidian" ? mockObsidian : realRequire(id)),
    console,
    setTimeout,
    clearTimeout,
    Promise,
  };
  vm.runInNewContext(code, sandbox, { filename: bundlePath });
  return {
    PluginClass: module.exports.default || module.exports,
    Notice: mockObsidian.Notice,
  };
}

function createFakeApp(initialFiles, activePath = null) {
  const files = new Map();
  for (const [filePath, entry] of Object.entries(initialFiles)) {
    files.set(filePath, {
      file: { path: filePath, basename: path.basename(filePath, ".md") },
      frontmatter: entry.frontmatter ? structuredClone(entry.frontmatter) : {},
      body: entry.body ?? "",
    });
  }

  const buildContent = (rec) => {
    const entries = Object.entries(rec.frontmatter);
    if (entries.length === 0) return rec.body;
    const yaml = entries
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? `[${v.join(", ")}]` : v}`)
      .join("\n");
    return `---\n${yaml}\n---\n${rec.body}`;
  };

  const app = {
    vault: {
      getMarkdownFiles: () => Array.from(files.values()).map((r) => r.file),
      read: async (file) => buildContent(files.get(file.path)),
      modify: async (file, content) => {
        const rec = files.get(file.path);
        const match = content.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
        if (match) {
          const fm = {};
          for (const line of match[1].split("\n")) {
            const idx = line.indexOf(":");
            if (idx > -1) {
              const k = line.slice(0, idx).trim();
              const v = line.slice(idx + 1).trim();
              fm[k] = v;
            }
          }
          rec.frontmatter = fm;
          rec.body = match[2];
        } else {
          rec.frontmatter = {};
          rec.body = content;
        }
      },
    },
    metadataCache: {
      getFileCache: (file) => {
        const rec = files.get(file.path);
        return rec ? { frontmatter: rec.frontmatter } : null;
      },
      trigger: () => {},
    },
    fileManager: {
      processFrontMatter: async (file, fn) => {
        const rec = files.get(file.path);
        fn(rec.frontmatter);
      },
    },
    workspace: {
      getActiveFile: () => (activePath && files.has(activePath) ? files.get(activePath).file : null),
      detachLeavesOfType: () => {},
    },
  };

  return { app, files };
}

function makePlugin(initialFiles = {}, activePath = null) {
  const { PluginClass, Notice } = loadPluginClass();
  Notice.messages = [];
  const { app, files } = createFakeApp(initialFiles, activePath);
  const plugin = new PluginClass(app, { id: "yaml-master", name: "YAML Master" });
  return { plugin, app, files, Notice };
}

describe("YAML Master - logique métier", () => {
  it("stringify formate correctement tous les types de valeurs", () => {
    const { plugin } = makePlugin();
    assert.equal(plugin.stringify(null), "(vide)");
    assert.equal(plugin.stringify(undefined), "(vide)");
    assert.equal(plugin.stringify(""), "(vide)");
    assert.equal(plugin.stringify([]), "(vide)");
    assert.equal(plugin.stringify({}), "(vide)");
    assert.equal(plugin.stringify(["a", "b"]), "a, b");
    assert.equal(plugin.stringify(42), "42");
    assert.equal(plugin.stringify(true), "true");
    assert.equal(plugin.stringify("bonjour"), "bonjour");
    assert.equal(plugin.stringify({ a: 1 }), '{"a":1}');
  });

  it("addKey ajoute la clé avec conversion de type sans écraser l'existant", async () => {
    const { plugin, files } = makePlugin({
      "a.md": { frontmatter: { statut: "existant" } },
      "b.md": { frontmatter: {} },
    });

    await plugin.addKey("statut", "nouveau", true);
    assert.equal(files.get("a.md").frontmatter.statut, "existant");
    assert.equal(files.get("b.md").frontmatter.statut, "nouveau");

    await plugin.addKey("priorite", "3", true);
    assert.equal(files.get("b.md").frontmatter.priorite, 3);

    await plugin.addKey("publie", "true", true);
    assert.equal(files.get("b.md").frontmatter.publie, true);
  });

  it("addKey respecte l'option fichier actif uniquement", async () => {
    const { plugin, files } = makePlugin(
      {
        "a.md": { frontmatter: {} },
        "b.md": { frontmatter: {} },
      },
      "a.md"
    );

    await plugin.addKey("note", "oui", false);
    assert.equal(files.get("a.md").frontmatter.note, "oui");
    assert.equal(files.get("b.md").frontmatter.note, undefined);
  });

  it("updateValue ne modifie que les fichiers avec l'ancienne valeur", async () => {
    const { plugin, files } = makePlugin({
      "a.md": { frontmatter: { statut: "brouillon" } },
      "b.md": { frontmatter: { statut: "publié" } },
    });

    await plugin.updateValue("statut", "brouillon", "en-relecture");
    assert.equal(files.get("a.md").frontmatter.statut, "en-relecture");
    assert.equal(files.get("b.md").frontmatter.statut, "publié");
  });

  it("transferValue déplace une valeur et formate les tags", async () => {
    const { plugin, files } = makePlugin({
      "a.md": { frontmatter: { categorie: "mon sujet", tags: ["existant"] } },
      "b.md": { frontmatter: { categorie: "autre sujet" } },
    });

    await plugin.transferValue("categorie", "tags", "mon sujet");
    assert.equal(files.get("a.md").frontmatter.categorie, undefined);
    assert.deepEqual(files.get("a.md").frontmatter.tags, ["existant", "mon-sujet"]);
    assert.equal(files.get("b.md").frontmatter.categorie, "autre sujet");
  });

  it("collectKeys agrège les clés et comptes en ignorant position", () => {
    const { plugin } = makePlugin({
      "a.md": { frontmatter: { statut: "ok", position: { line: 1 } } },
      "b.md": { frontmatter: { statut: "ok", auteur: "Walden" } },
    });

    const keys = plugin.collectKeys();
    assert.deepEqual(Array.from(keys.map((k) => k.key)), ["auteur", "statut"]);
    assert.equal(keys[1].files.length, 2);
    assert.equal(keys[1].values.get("ok"), 2);
  });

  it("gère les statuts couleur, filtres et clés repliées", async () => {
    const { plugin } = makePlugin();

    await plugin.toggleKeyStatus("tags", "rouge", true);
    assert.deepEqual(Array.from(plugin.getKeyStatuses("tags")), ["rouge"]);
    await plugin.toggleKeyStatus("tags", "rouge", false);
    assert.deepEqual(Array.from(plugin.getKeyStatuses("tags")), []);

    await plugin.toggleKeyCollapse("tags");
    assert.equal(plugin.isKeyCollapsed("tags"), true);
    await plugin.toggleKeyCollapse("tags");
    assert.equal(plugin.isKeyCollapsed("tags"), false);

    await plugin.toggleColorFilter("bleu", true);
    assert.deepEqual(Array.from(plugin.getColorFilters()), ["bleu"]);
    await plugin.toggleColorFilter("bleu", false);
    assert.deepEqual(Array.from(plugin.getColorFilters()), []);
  });

  it("deleteKey supprime la clé YAML sans jamais toucher au corps de la note", async () => {
    const body = "Ceci est un texte.\nstatut: ligne dans le corps à conserver";
    const { plugin, files, Notice } = makePlugin({
      "a.md": { frontmatter: { statut: "brouillon", auteur: "Walden" }, body },
      "b.md": { frontmatter: { auteur: "Autre" }, body },
    });

    await plugin.deleteKey("statut");
    assert.equal(files.get("a.md").frontmatter.statut, undefined);
    assert.equal(files.get("a.md").frontmatter.auteur, "Walden");
    assert.equal(files.get("a.md").body, body);
    assert.equal(files.get("b.md").frontmatter.auteur, "Autre");
    assert.equal(Notice.messages.length, 1);
  });

  it("deleteValue ne supprime que la valeur correspondante sans toucher au corps", async () => {
    const body = "statut: brouillon";
    const { plugin, files } = makePlugin({
      "a.md": { frontmatter: { statut: "brouillon" }, body },
      "b.md": { frontmatter: { statut: "publié" }, body },
    });

    await plugin.deleteValue("statut", "brouillon");
    assert.equal(files.get("a.md").frontmatter.statut, undefined);
    assert.equal(files.get("a.md").body, body);
    assert.equal(files.get("b.md").frontmatter.statut, "publié");
  });
});
