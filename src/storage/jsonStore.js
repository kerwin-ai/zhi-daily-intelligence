import fs from "node:fs/promises";
import path from "node:path";

export class JsonStore {
  constructor(filePath, seedFactory) {
    this.filePath = filePath;
    this.seedFactory = seedFactory;
    this.data = null;
    this.writeQueue = Promise.resolve();
  }

  async load() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      this.data = JSON.parse(raw);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      this.data = await this.seedFactory();
      await this.save();
    }
    return this.data;
  }

  async save() {
    const payload = JSON.stringify(this.data, null, 2);
    this.writeQueue = this.writeQueue.then(() =>
      fs.writeFile(this.filePath, `${payload}\n`, "utf8")
    );
    return this.writeQueue;
  }

  snapshot() {
    return structuredClone(this.data);
  }

  async update(mutator) {
    const draft = structuredClone(this.data);
    const result = await mutator(draft);
    this.data = draft;
    await this.save();
    return result ?? this.snapshot();
  }
}
