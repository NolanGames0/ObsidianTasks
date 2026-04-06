// ─────────────────────────────────────────────────────────────
// Obsidian Tasks format parser & serializer
// Supports: priorities, due dates, tags, subtasks, completion
// ─────────────────────────────────────────────────────────────

export const PRIORITY_ORDER = { urgent: 4, high: 3, normal: 2, medium: 1, low: 0 };

export const PRIORITY_EMOJI = {
  urgent: '🔺',
  high: '⏫',
  medium: '🔼',
  low: '🔽',
  normal: '',
};

export const PRIORITY_LABEL = {
  urgent: '🔺 Urgent',
  high: '⏫ High',
  medium: '🔼 Med',
  normal: 'Normal',
  low: '🔽 Low',
};

// ── Meta extraction ──────────────────────────────────────────

function parseMeta(rawText) {
  // Tags: #Word
  const tags = [...rawText.matchAll(/#(\w+)/g)].map((m) => m[1]);

  // Priority via emoji
  let priority = 'normal';
  if (rawText.includes('🔺')) priority = 'urgent';
  else if (rawText.includes('⏫')) priority = 'high';
  else if (rawText.includes('🔼')) priority = 'medium';
  else if (rawText.includes('🔽')) priority = 'low';

  const g = (re) => rawText.match(re)?.[1] ?? null;

  // Due date: 📅 date or [due:: date] dataview format
  const dueDate =
    g(/📅 (\d{4}-\d{2}-\d{2})/) ||
    g(/\[due:: (\d{4}-\d{2}-\d{2})\]/) ||
    null;

  const scheduledDate = g(/⏳ (\d{4}-\d{2}-\d{2})/);
  const completionDate = g(/✅ (\d{4}-\d{2}-\d{2})/);
  const taskId = g(/🆔 (\d+)/);

  // Clean display text: strip all emoji metadata, wikilinks, tags, dates
  const cleanText = rawText
    .replace(/📅 \d{4}-\d{2}-\d{2}( \d{2}:\d{2})?/g, '')
    .replace(/⏳ \d{4}-\d{2}-\d{2}( \d{2}:\d{2})?/g, '')
    .replace(/🛫 \d{4}-\d{2}-\d{2}( \d{2}:\d{2})?/g, '')
    .replace(/✅ \d{4}-\d{2}-\d{2}/g, '')
    .replace(/➕ \d{4}-\d{2}-\d{2}/g, '')
    .replace(/\[due:: \d{4}-\d{2}-\d{2}\]/g, '')
    .replace(/@due\([^)]+\)/g, '')
    .replace(/\(@[^)]+\)/g, '')
    .replace(/🆔 \d+/g, '')
    .replace(/[🔺⏫🔼🔽]/g, '')
    .replace(/\[\[([^\]]+)\]\]/g, '$1') // [[wikilink]] → plain text
    .replace(/#\w+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return { tags, priority, dueDate, scheduledDate, completionDate, taskId, cleanText };
}

// ── Parse full markdown ──────────────────────────────────────

export function parseMarkdown(content) {
  const lines = content.split('\n');
  const flat = [];

  lines.forEach((line, idx) => {
    // Match any number of leading tabs, then "- [ ]" or "- [x]"
    const m = line.match(/^(\t*)- \[([ x])\] (.*)/);
    if (!m) return;

    flat.push({
      id: String(idx),
      lineIndex: idx,
      indent: m[1].length,
      completed: m[2] === 'x',
      rawText: m[3],
      children: [],
      parentId: null,
      ...parseMeta(m[3]),
    });
  });

  // Build parent→child hierarchy using indent stack
  const stack = [];
  flat.forEach((task) => {
    while (stack.length > 0 && stack[stack.length - 1].indent >= task.indent) {
      stack.pop();
    }
    if (stack.length > 0) {
      task.parentId = stack[stack.length - 1].id;
      stack[stack.length - 1].children.push(task);
    }
    stack.push(task);
  });

  const allTags = [...new Set(flat.flatMap((t) => t.tags))].sort();

  return {
    lines,
    tasks: flat,
    rootTasks: flat.filter((t) => t.parentId === null),
    allTags,
  };
}

// ── Toggle task completion ────────────────────────────────────

export function toggleTask(lines, task) {
  const today = todayStr();
  let rawText = task.rawText;
  const nowCompleted = !task.completed;

  // Remove existing completion date first
  rawText = rawText.replace(/\s*✅ \d{4}-\d{2}-\d{2}/g, '').trim();

  if (nowCompleted) {
    rawText += ` ✅ ${today}`;
  }

  const indent = '\t'.repeat(task.indent);
  const newLines = [...lines];
  newLines[task.lineIndex] = `${indent}- [${nowCompleted ? 'x' : ' '}] ${rawText}`;
  return newLines;
}

// ── Build a new task line ─────────────────────────────────────

export function buildTaskLine({ text, priority, dueDate, tags }) {
  let raw = text.trim();

  if (tags && tags.length > 0) {
    raw += ' ' + tags.map((t) => `#${t.replace(/^#/, '')}`).join(' ');
  }
  if (priority && priority !== 'normal' && PRIORITY_EMOJI[priority]) {
    raw += ` ${PRIORITY_EMOJI[priority]}`;
  }
  if (dueDate) {
    raw += ` 📅 ${dueDate}`;
  }
  raw += ` ➕ ${todayStr()}`;

  return `- [ ] ${raw}`;
}

// ── Delete a task and all its subtasks ───────────────────────

export function deleteTask(lines, task) {
  const toRemove = new Set();

  function collect(node) {
    toRemove.add(node.lineIndex);
    node.children.forEach(collect);
  }
  collect(task);

  return lines.filter((_, i) => !toRemove.has(i));
}

// ── Helpers ──────────────────────────────────────────────────

export function todayStr() {
  return new Date().toISOString().split('T')[0];
}
