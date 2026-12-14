/**
 * Локальная модель (Страта) — источник статистики для панели токенов.
 *
 * Читает итоги прогонов передатчика задач: <runs>/<метка>/result.json
 * (поля task, steps, prompt_tokens, generated_tokens, ok, run_dir).
 * Ничего не пишет в workspace и не ходит в сеть — только файлы на диске.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

export const STRATA_PATH = "/api/deepseek-usage/strata";
export const STRATA_REPORT_PATH = "/api/deepseek-usage/strata-report";

const DEFAULT_DIRS = [
  path.join(os.homedir(), "OneDrive", "Документы", "deepseek-harness", "default-workspace", "_strata", "runs"),
  path.join(os.homedir(), "OneDrive", "Documents", "deepseek-harness", "default-workspace", "_strata", "runs"),
];

export function createStrataSource(options = {}) {
  const dir = options.runsDir || process.env.STRATA_RUNS_DIR || DEFAULT_DIRS.find((d) => fs.existsSync(d)) || DEFAULT_DIRS[0];

  function loadRuns() {
    const rows = [];
    let names = [];
    try { names = fs.readdirSync(dir); } catch { return rows; }
    for (const name of names) {
      const f = path.join(dir, name, "result.json");
      let raw;
      try { raw = fs.readFileSync(f, "utf8"); } catch { continue; }
      let j;
      try { j = JSON.parse(raw); } catch { continue; }
      const m = /^(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})/.exec(name);
      const rawTask = String(j.task || "");
      const zi = rawTask.indexOf("ЗАДАЧА:");
      const taskText = (zi >= 0 ? rawTask.slice(zi + 7) : rawTask).replace(/\s+/g, " ").trim().slice(0, 120);
      rows.push({
        stamp: m ? m[1] + " " + m[2] + ":" + m[3] : name,
        date: m ? m[1] : String(name).slice(0, 10),
        task: taskText,
        session: String(j.session || ""),
        steps: Number(j.steps) || 0,
        prompt: Number(j.prompt_tokens) || 0,
        generated: Number(j.generated_tokens) || 0,
        ok: !!j.ok,
      });
    }
    rows.sort((a, b) => a.stamp.localeCompare(b.stamp));
    return rows;
  }

  function query() {
    const runs = loadRuns();
    const byDay = {};
    let prompt = 0, generated = 0, ok = 0;
    for (const r of runs) {
      prompt += r.prompt; generated += r.generated; if (r.ok) ok++;
      const d = byDay[r.date] || (byDay[r.date] = { runs: 0, prompt: 0, generated: 0 });
      d.runs++; d.prompt += r.prompt; d.generated += r.generated;
    }
    return {
      ok: true,
      source: "strata",
      dir,
      available: fs.existsSync(dir),
      totals: { runs: runs.length, ok, prompt, generated, tokens: prompt + generated },
      byDay,
      runs,
    };
  }

  return { query, dir };
}
