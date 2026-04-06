import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  parseMarkdown,
  toggleTask,
  buildTaskLine,
  deleteTask,
  PRIORITY_ORDER,
} from '../parser';
import TaskCard from '../components/TaskCard';
import AddTaskModal from '../components/AddTaskModal';
import { colors, spacing, radius, fontSize } from '../theme';

// ── Constants ─────────────────────────────────────────────────

const FILTER_TABS = [
  { key: 'active', label: 'Active' },
  { key: 'all',    label: 'All' },
  { key: 'done',   label: 'Done' },
];

const SORT_OPTIONS = [
  { key: 'priority', label: '⬆ Priority' },
  { key: 'due',      label: '📅 Due Date' },
  { key: 'tag',      label: '# Tag' },
  { key: 'none',     label: '≡ File Order' },
];

// ── HomeScreen ────────────────────────────────────────────────

export default function HomeScreen({ rawLines, parsed, isLoading, onUpdate }) {
  const insets = useSafeAreaInsets();

  const [filter, setFilter]           = useState('active');
  const [tagFilter, setTagFilter]     = useState(null);
  const [sort, setSort]               = useState('priority');
  const [sortMenuOpen, setSortMenu]   = useState(false);
  const [showAddModal, setShowModal]  = useState(false);
  const [refreshing, setRefreshing]   = useState(false);

  // ── File import ─────────────────────────────────────────────

  const handleImport = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        // Use */* to ensure .md files are selectable on all Android versions
        type: '*/*',
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];
      const content = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const p = parseMarkdown(content);
      onUpdate(p.lines);
      setTagFilter(null);
    } catch (e) {
      Alert.alert(
        'Import Failed',
        'Could not read the selected file. Make sure you select a .md markdown file.'
      );
    }
  };

  // ── File export ─────────────────────────────────────────────

  const handleExport = async () => {
    if (!rawLines) return;

    try {
      const content = rawLines.join('\n');
      const tempPath = FileSystem.cacheDirectory + 'Tasks.md';

      await FileSystem.writeAsStringAsync(tempPath, content, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(tempPath, {
          mimeType: 'text/markdown',
          dialogTitle: 'Save Tasks.md to your Obsidian vault',
          UTI: 'public.plain-text',
        });
      } else {
        Alert.alert(
          'Exported',
          `Saved to cache: ${tempPath}\n\nUse a file manager to move it to your vault.`
        );
      }
    } catch (e) {
      Alert.alert('Export Failed', String(e));
    }
  };

  // ── Task actions ─────────────────────────────────────────────

  const handleToggle = useCallback(
    (task) => {
      if (!rawLines) return;
      onUpdate(toggleTask(rawLines, task));
    },
    [rawLines, onUpdate]
  );

  const handleDelete = useCallback(
    (task) => {
      if (!rawLines) return;
      onUpdate(deleteTask(rawLines, task));
    },
    [rawLines, onUpdate]
  );

  const handleAdd = useCallback(
    ({ text, priority, dueDate, tags }) => {
      if (!rawLines) return;
      const newLine = buildTaskLine({ text, priority, dueDate, tags });
      onUpdate([...rawLines, newLine]);
    },
    [rawLines, onUpdate]
  );

  // ── Derived task list ─────────────────────────────────────────

  const filteredTasks = useMemo(() => {
    if (!parsed) return [];
    let list = parsed.rootTasks;

    // Tag filter
    if (tagFilter) {
      list = list.filter(
        (t) =>
          t.tags.includes(tagFilter) ||
          t.children.some((c) => c.tags.includes(tagFilter))
      );
    }

    // Status filter
    if (filter === 'active') list = list.filter((t) => !t.completed);
    else if (filter === 'done') list = list.filter((t) => t.completed);

    // Sort
    if (sort === 'priority') {
      list = [...list].sort(
        (a, b) => (PRIORITY_ORDER[b.priority] ?? 0) - (PRIORITY_ORDER[a.priority] ?? 0)
      );
    } else if (sort === 'due') {
      list = [...list].sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    } else if (sort === 'tag') {
      list = [...list].sort((a, b) =>
        (a.tags[0] ?? 'zzz').localeCompare(b.tags[0] ?? 'zzz')
      );
    }

    return list;
  }, [parsed, filter, tagFilter, sort]);

  // ── Stats ─────────────────────────────────────────────────────

  const stats = useMemo(() => {
    if (!parsed) return null;
    const total = parsed.rootTasks.length;
    const done = parsed.rootTasks.filter((t) => t.completed).length;
    return {
      total,
      done,
      active: total - done,
      pct: total ? Math.round((done / total) * 100) : 0,
    };
  }, [parsed]);

  // ── Render states ─────────────────────────────────────────────

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.root, styles.centered]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading…</Text>
      </SafeAreaView>
    );
  }

  if (!rawLines) {
    return <WelcomeScreen onImport={handleImport} />;
  }

  const currentSortLabel = SORT_OPTIONS.find((o) => o.key === sort)?.label ?? 'Sort';

  return (
    <SafeAreaView style={styles.root} edges={['top']}>

      {/* ── Header ────────────────────────────────────── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Tasks</Text>
          {stats && (
            <Text style={styles.headerSub}>
              {stats.active} active · {stats.done} done
            </Text>
          )}
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.headerBtn} onPress={handleImport}>
            <Text style={styles.headerBtnText}>📂</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.headerBtn, styles.headerBtnExport]}
            onPress={handleExport}
          >
            <Text style={[styles.headerBtnText, { color: colors.primaryLight }]}>
              ↑ Export
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Progress strip ─────────────────────────────── */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${stats?.pct ?? 0}%` }]} />
      </View>

      {/* ── Filters ───────────────────────────────────── */}
      <View style={styles.filterBar}>
        {/* Tab row */}
        <View style={styles.tabRow}>
          {FILTER_TABS.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tab, filter === tab.key && styles.tabActive]}
              onPress={() => { setFilter(tab.key); setSortMenu(false); }}
            >
              <Text style={[styles.tabText, filter === tab.key && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}

          {/* Spacer */}
          <View style={{ flex: 1 }} />

          {/* Sort button */}
          <TouchableOpacity
            style={[styles.sortBtn, sortMenuOpen && styles.sortBtnOpen]}
            onPress={() => setSortMenu((o) => !o)}
          >
            <Text style={[styles.sortBtnText, sortMenuOpen && { color: colors.primaryLight }]}>
              {currentSortLabel}
            </Text>
            <Text style={styles.sortCaret}>{sortMenuOpen ? '▴' : '▾'}</Text>
          </TouchableOpacity>
        </View>

        {/* Sort dropdown */}
        {sortMenuOpen && (
          <View style={styles.sortDropdown}>
            {SORT_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.key}
                style={[styles.sortOpt, sort === opt.key && styles.sortOptActive]}
                onPress={() => { setSort(opt.key); setSortMenu(false); }}
              >
                <Text style={[styles.sortOptText, sort === opt.key && styles.sortOptTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Tag filter chips */}
        {parsed?.allTags.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tagRow}
            style={styles.tagScroller}
          >
            <TouchableOpacity
              style={[styles.tagChip, !tagFilter && styles.tagChipActive]}
              onPress={() => setTagFilter(null)}
            >
              <Text style={[styles.tagChipText, !tagFilter && styles.tagChipTextActive]}>
                All
              </Text>
            </TouchableOpacity>

            {parsed.allTags.map((tag) => (
              <TouchableOpacity
                key={tag}
                style={[styles.tagChip, tagFilter === tag && styles.tagChipActive]}
                onPress={() => setTagFilter(tagFilter === tag ? null : tag)}
              >
                <Text style={[styles.tagChipText, tagFilter === tag && styles.tagChipTextActive]}>
                  #{tag}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>

      {/* ── Task list ─────────────────────────────────── */}
      <FlatList
        data={filteredTasks}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TaskCard
            task={item}
            onToggle={handleToggle}
            onDelete={handleDelete}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 80 },
        ]}
        ListEmptyComponent={<EmptyState filter={filter} />}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => setRefreshing(false)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />

      {/* ── FAB ──────────────────────────────────────── */}
      <View style={[styles.fabWrap, { bottom: insets.bottom + spacing.lg }]}>
        <TouchableOpacity
          style={styles.fab}
          onPress={() => setShowModal(true)}
          activeOpacity={0.85}
        >
          <Text style={styles.fabText}>+  Add Task</Text>
        </TouchableOpacity>
      </View>

      {/* ── Add Task Modal ───────────────────────────── */}
      <AddTaskModal
        visible={showAddModal}
        onClose={() => setShowModal(false)}
        onAdd={handleAdd}
      />
    </SafeAreaView>
  );
}

// ── Sub-components ────────────────────────────────────────────

function WelcomeScreen({ onImport }) {
  return (
    <SafeAreaView style={[styles.root, styles.welcome]}>
      <Text style={styles.welcomeEmoji}>📋</Text>
      <Text style={styles.welcomeTitle}>Obsidian Tasks</Text>
      <Text style={styles.welcomeBody}>
        A native companion for your Obsidian Tasks.md file.{'\n'}
        Import once — your tasks are cached between sessions.
      </Text>
      <TouchableOpacity style={styles.welcomeBtn} onPress={onImport} activeOpacity={0.85}>
        <Text style={styles.welcomeBtnText}>📂  Open Tasks.md</Text>
      </TouchableOpacity>
      <Text style={styles.welcomeHint}>
        Long-press any task to delete it.{'\n'}
        Use Export to save changes back to your vault.
      </Text>
    </SafeAreaView>
  );
}

function EmptyState({ filter }) {
  const icon = filter === 'done' ? '📭' : '✅';
  const title =
    filter === 'active' ? 'All caught up!' : filter === 'done' ? 'No completed tasks' : 'No tasks';
  const sub =
    filter === 'active'
      ? 'No active tasks. Tap + to add one.'
      : 'Try a different filter.';

  return (
    <View style={styles.empty}>
      <Text style={styles.emptyIcon}>{icon}</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptySub}>{sub}</Text>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  loadingText: {
    fontSize: fontSize.sm,
    color: colors.text3,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: fontSize.xl,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: fontSize.xs,
    color: colors.text3,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.xs,
    alignItems: 'center',
  },
  headerBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.sm,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
    minWidth: 40,
    alignItems: 'center',
  },
  headerBtnExport: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryDim,
  },
  headerBtnText: {
    fontSize: 13,
    color: colors.text2,
    fontWeight: '500',
  },

  // Progress bar
  progressTrack: {
    height: 3,
    backgroundColor: colors.surface2,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },

  // Filter bar
  filterBar: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.sm,
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.xs,
    alignItems: 'center',
  },
  tab: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text3,
  },
  tabTextActive: {
    color: 'white',
  },

  // Sort
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.sm,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sortBtnOpen: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryDim,
  },
  sortBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text2,
  },
  sortCaret: {
    fontSize: 9,
    color: colors.text3,
  },
  sortDropdown: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.xs,
    backgroundColor: colors.surface2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
  },
  sortOpt: {
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sortOptActive: {
    backgroundColor: colors.primaryDim,
  },
  sortOptText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.text2,
  },
  sortOptTextActive: {
    color: colors.primaryLight,
    fontWeight: '700',
  },

  // Tags
  tagScroller: {
    marginTop: spacing.sm,
  },
  tagRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
  },
  tagChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tagChipActive: {
    backgroundColor: colors.primaryDim,
    borderColor: colors.primary,
  },
  tagChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.text3,
  },
  tagChipTextActive: {
    color: colors.primaryLight,
  },

  // Task list
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },

  // FAB
  fabWrap: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
  },
  fab: {
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: radius.md,
    alignItems: 'center',
    elevation: 8,
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  fabText: {
    color: 'white',
    fontSize: fontSize.md,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  // Welcome
  welcome: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  welcomeEmoji: {
    fontSize: 72,
    marginBottom: spacing.xl,
  },
  welcomeTitle: {
    fontSize: fontSize.xxl,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.5,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  welcomeBody: {
    fontSize: fontSize.base,
    color: colors.text2,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xxl,
  },
  welcomeBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xxl,
    paddingVertical: 15,
    borderRadius: radius.md,
    elevation: 8,
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  welcomeBtnText: {
    color: 'white',
    fontSize: fontSize.md,
    fontWeight: '700',
  },
  welcomeHint: {
    fontSize: 12,
    color: colors.text3,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: spacing.xl,
  },

  // Empty state
  empty: {
    alignItems: 'center',
    paddingTop: 64,
    paddingHorizontal: spacing.xl,
  },
  emptyIcon: {
    fontSize: 52,
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.text2,
    marginBottom: spacing.xs,
  },
  emptySub: {
    fontSize: 13,
    color: colors.text3,
    textAlign: 'center',
  },
});
