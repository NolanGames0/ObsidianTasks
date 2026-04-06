import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  LayoutAnimation,
  UIManager,
  Platform,
} from 'react-native';
import {
  colors,
  PRIORITY_COLORS,
  PRIORITY_DIM,
  PRIORITY_LABELS,
  spacing,
  radius,
  fontSize,
} from '../theme';

// Enable layout animations on Android
if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

// ── Helpers ──────────────────────────────────────────────────

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function formatDate(dateStr) {
  if (!dateStr) return null;
  const today = todayStr();
  const diff = Math.round(
    (new Date(dateStr + 'T00:00:00') - new Date(today + 'T00:00:00')) / 86400000
  );
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function isOverdue(dateStr, completed) {
  if (!dateStr || completed) return false;
  return dateStr < todayStr();
}

function countDeep(task) {
  let total = task.children.length;
  let done = task.children.filter((c) => c.completed).length;
  task.children.forEach((c) => {
    const sub = countDeep(c);
    total += sub.total;
    done += sub.done;
  });
  return { total, done };
}

// ── Recursive subtask row ────────────────────────────────────
// Renders a subtask and its own children indented below it.

function SubtaskRow({ task, onToggle, depth }) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = task.children.length > 0;
  const indentLeft = depth * 16;

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((e) => !e);
  };

  return (
    <View style={{ marginLeft: indentLeft }}>
      {/* Row */}
      <View style={styles.subRow}>
        {/* Checkbox */}
        <TouchableOpacity
          style={[styles.subCheckbox, task.completed && styles.subCheckboxDone]}
          onPress={() => onToggle(task)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          {task.completed && <Text style={styles.subCheckmark}>✓</Text>}
        </TouchableOpacity>

        {/* Text + expand button */}
        <TouchableOpacity
          style={styles.subBody}
          onPress={hasChildren ? toggle : undefined}
          activeOpacity={hasChildren ? 0.7 : 1}
        >
          <Text
            style={[styles.subText, task.completed && styles.subTextDone]}
            numberOfLines={3}
          >
            {task.cleanText}
          </Text>

          {/* Sub-meta chips */}
          {(task.dueDate || task.tags.length > 0) && (
            <View style={styles.subMeta}>
              {task.dueDate && (
                <View
                  style={[
                    styles.subChip,
                    isOverdue(task.dueDate, task.completed) && styles.subChipOverdue,
                  ]}
                >
                  <Text
                    style={[
                      styles.subChipText,
                      isOverdue(task.dueDate, task.completed) && styles.subChipTextOverdue,
                    ]}
                  >
                    📅 {formatDate(task.dueDate)}
                  </Text>
                </View>
              )}
              {task.tags.map((tag) => (
                <View key={tag} style={[styles.subChip, styles.subChipTag]}>
                  <Text style={[styles.subChipText, styles.subChipTextTag]}>#{tag}</Text>
                </View>
              ))}
            </View>
          )}
        </TouchableOpacity>

        {/* Expand/collapse indicator */}
        {hasChildren && (
          <TouchableOpacity onPress={toggle} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.expandIcon}>{expanded ? '▾' : '▸'}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Connector line for nested children */}
      {hasChildren && expanded && (
        <View style={styles.subChildren}>
          {task.children.map((child) => (
            <SubtaskRow key={child.id} task={child} onToggle={onToggle} depth={0} />
          ))}
        </View>
      )}
    </View>
  );
}

// ── Main TaskCard ─────────────────────────────────────────────

export default function TaskCard({ task, onToggle, onDelete }) {
  const [subtasksExpanded, setSubtasksExpanded] = useState(true);

  const hasChildren = task.children.length > 0;
  const overdue = isOverdue(task.dueDate, task.completed);
  const priorityColor = task.completed
    ? colors.done
    : PRIORITY_COLORS[task.priority] ?? colors.normal;

  // Deep subtask stats
  const { total: subTotal, done: subDone } = countDeep(task);
  const subPct = subTotal > 0 ? (subDone / subTotal) * 100 : 0;

  const handleLongPress = () => {
    Alert.alert(
      'Delete Task',
      `"${task.cleanText}"${hasChildren ? `\n\n(This will also delete ${subTotal} subtask${subTotal !== 1 ? 's' : ''})` : ''}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(task),
        },
      ]
    );
  };

  const toggleSubtasks = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSubtasksExpanded((e) => !e);
  };

  return (
    <TouchableOpacity
      activeOpacity={0.92}
      onLongPress={handleLongPress}
      style={[styles.card, task.completed && styles.cardDone]}
    >
      {/* Left priority accent bar */}
      <View style={[styles.accentBar, { backgroundColor: priorityColor }]} />

      <View style={styles.inner}>
        {/* ── Main task row ─────────────────────────── */}
        <View style={styles.taskRow}>
          {/* Checkbox */}
          <TouchableOpacity
            style={[
              styles.checkbox,
              !task.completed && { borderColor: priorityColor },
              task.completed && styles.checkboxDone,
            ]}
            onPress={() => onToggle(task)}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
          >
            {task.completed && <Text style={styles.checkmark}>✓</Text>}
          </TouchableOpacity>

          {/* Body */}
          <View style={styles.taskBody}>
            <Text
              style={[styles.taskText, task.completed && styles.taskTextDone]}
              numberOfLines={4}
            >
              {task.cleanText}
            </Text>

            {/* Meta chips */}
            <View style={styles.metaRow}>
              {/* Priority (skip 'normal' — it's the default) */}
              {task.priority !== 'normal' && !task.completed && (
                <View
                  style={[
                    styles.chip,
                    { backgroundColor: PRIORITY_DIM[task.priority] },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: PRIORITY_COLORS[task.priority] },
                    ]}
                  >
                    {PRIORITY_LABELS[task.priority]}
                  </Text>
                </View>
              )}

              {/* Due date */}
              {task.dueDate && (
                <View style={[styles.chip, overdue && styles.chipOverdue]}>
                  <Text
                    style={[
                      styles.chipText,
                      styles.chipDateText,
                      overdue && styles.chipOverdueText,
                    ]}
                  >
                    📅 {formatDate(task.dueDate)}
                    {overdue ? ' ⚠' : ''}
                  </Text>
                </View>
              )}

              {/* Tags */}
              {task.tags.map((tag) => (
                <View key={tag} style={[styles.chip, styles.chipTag]}>
                  <Text style={[styles.chipText, styles.chipTagText]}>#{tag}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* ── Subtasks section ──────────────────────── */}
        {hasChildren && (
          <>
            {/* Subtask header with progress */}
            <TouchableOpacity
              style={styles.subHeader}
              onPress={toggleSubtasks}
              activeOpacity={0.7}
            >
              {/* Progress bar */}
              <View style={styles.subProgress}>
                <View
                  style={[
                    styles.subProgressFill,
                    { width: `${subPct}%` },
                    subPct === 100 && { backgroundColor: colors.done },
                  ]}
                />
              </View>

              <Text style={styles.subCount}>
                {subDone}/{subTotal}
              </Text>

              <Text style={styles.subToggleIcon}>
                {subtasksExpanded ? '▾' : '▸'}
              </Text>
            </TouchableOpacity>

            {/* Subtask list */}
            {subtasksExpanded && (
              <View style={styles.subList}>
                {task.children.map((child) => (
                  <SubtaskRow
                    key={child.id}
                    task={child}
                    onToggle={onToggle}
                    depth={0}
                  />
                ))}
              </View>
            )}
          </>
        )}
      </View>
    </TouchableOpacity>
  );
}

// ── Styles ────────────────────────────────────────────────────

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  cardDone: {
    opacity: 0.5,
  },

  // Accent bar
  accentBar: {
    width: 4,
    flexShrink: 0,
  },

  inner: {
    flex: 1,
    padding: spacing.md,
  },

  // Main task row
  taskRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },

  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2.5,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  checkboxDone: {
    backgroundColor: colors.done,
    borderColor: colors.done,
  },
  checkmark: {
    color: 'white',
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 15,
  },

  taskBody: {
    flex: 1,
  },

  taskText: {
    fontSize: fontSize.base,
    color: colors.text,
    lineHeight: 21,
    fontWeight: '400',
  },
  taskTextDone: {
    textDecorationLine: 'line-through',
    color: colors.text3,
  },

  // Meta chips
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: 7,
  },

  chip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipText: {
    fontSize: fontSize.xs,
    fontWeight: '500',
    color: colors.text2,
  },
  chipDateText: {
    color: colors.text2,
  },
  chipOverdue: {
    backgroundColor: colors.urgentDim,
    borderColor: 'rgba(244,63,94,0.3)',
  },
  chipOverdueText: {
    color: colors.urgent,
  },
  chipTag: {
    backgroundColor: colors.primaryDim,
    borderColor: 'rgba(124,58,237,0.3)',
  },
  chipTagText: {
    color: colors.primaryLight,
  },

  // Subtask header
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  subProgress: {
    flex: 1,
    height: 3,
    backgroundColor: colors.surface3,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  subProgressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: radius.full,
  },
  subCount: {
    fontSize: fontSize.xs,
    color: colors.text3,
    fontWeight: '600',
  },
  subToggleIcon: {
    fontSize: 12,
    color: colors.text3,
  },

  // Subtask list
  subList: {
    marginTop: spacing.sm,
    gap: 10,
  },

  // Subtask row
  subRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  subCheckbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 2,
  },
  subCheckboxDone: {
    backgroundColor: colors.done,
    borderColor: colors.done,
  },
  subCheckmark: {
    color: 'white',
    fontSize: 10,
    fontWeight: '800',
    lineHeight: 12,
  },
  subBody: {
    flex: 1,
  },
  subText: {
    fontSize: 13,
    color: colors.text2,
    lineHeight: 19,
  },
  subTextDone: {
    textDecorationLine: 'line-through',
    color: colors.text3,
  },
  subMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 5,
  },
  subChip: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.full,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  subChipText: {
    fontSize: 10,
    fontWeight: '500',
    color: colors.text3,
  },
  subChipOverdue: {
    backgroundColor: colors.urgentDim,
    borderColor: 'rgba(244,63,94,0.3)',
  },
  subChipTextOverdue: {
    color: colors.urgent,
  },
  subChipTag: {
    backgroundColor: colors.primaryDim,
    borderColor: 'rgba(124,58,237,0.3)',
  },
  subChipTextTag: {
    color: colors.primaryLight,
  },
  expandIcon: {
    fontSize: 12,
    color: colors.text3,
    marginTop: 3,
  },
  subChildren: {
    marginTop: 8,
    paddingLeft: 16,
    gap: 8,
    borderLeftWidth: 1.5,
    borderLeftColor: colors.border,
  },
});
