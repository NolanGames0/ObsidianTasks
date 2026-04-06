import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, radius, fontSize } from '../theme';

const PRIORITIES = [
  { key: 'urgent', label: '🔺 Urgent', color: colors.urgent, dim: colors.urgentDim },
  { key: 'high',   label: '⏫ High',   color: colors.high,   dim: colors.highDim   },
  { key: 'normal', label: '  Normal', color: colors.text2,  dim: colors.surface2  },
  { key: 'low',    label: '🔽 Low',    color: colors.low,    dim: colors.lowDim    },
];

export default function AddTaskModal({ visible, onClose, onAdd }) {
  const insets = useSafeAreaInsets();

  const [text, setText] = useState('');
  const [priority, setPriority] = useState('normal');
  const [dueDate, setDueDate] = useState('');
  const [tags, setTags] = useState('');
  const [textError, setTextError] = useState(false);

  const reset = () => {
    setText('');
    setPriority('normal');
    setDueDate('');
    setTags('');
    setTextError(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleAdd = () => {
    if (!text.trim()) {
      setTextError(true);
      return;
    }

    const tagList = tags
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean);

    onAdd({
      text: text.trim(),
      priority,
      dueDate: dueDate.trim() || null,
      tags: tagList,
    });

    reset();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      {/* Tap-away backdrop */}
      <TouchableOpacity
        style={styles.backdrop}
        activeOpacity={1}
        onPress={handleClose}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.kav}
      >
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom + spacing.md, spacing.xl) },
          ]}
        >
          {/* Handle */}
          <View style={styles.handle} />

          <Text style={styles.title}>New Task</Text>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Task text */}
            <View style={styles.field}>
              <Text style={styles.label}>TASK</Text>
              <TextInput
                style={[styles.input, styles.inputMulti, textError && styles.inputErr]}
                value={text}
                onChangeText={(v) => { setText(v); setTextError(false); }}
                placeholder="What needs to be done?"
                placeholderTextColor={colors.text3}
                multiline
                numberOfLines={2}
                autoFocus
                textAlignVertical="top"
                returnKeyType="done"
                blurOnSubmit
              />
              {textError && (
                <Text style={styles.errText}>Please enter a task description.</Text>
              )}
            </View>

            {/* Priority */}
            <View style={styles.field}>
              <Text style={styles.label}>PRIORITY</Text>
              <View style={styles.priGrid}>
                {PRIORITIES.map((p) => {
                  const selected = priority === p.key;
                  return (
                    <TouchableOpacity
                      key={p.key}
                      style={[
                        styles.priBtn,
                        selected && {
                          borderColor: p.color,
                          backgroundColor: p.dim,
                        },
                      ]}
                      onPress={() => setPriority(p.key)}
                    >
                      <Text
                        style={[
                          styles.priBtnText,
                          selected && { color: p.color },
                        ]}
                      >
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Due date */}
            <View style={styles.field}>
              <Text style={styles.label}>
                DUE DATE{' '}
                <Text style={styles.labelHint}>(YYYY-MM-DD)</Text>
              </Text>
              <TextInput
                style={styles.input}
                value={dueDate}
                onChangeText={setDueDate}
                placeholder="2026-04-30"
                placeholderTextColor={colors.text3}
                keyboardType="numbers-and-punctuation"
                maxLength={10}
                returnKeyType="done"
              />
            </View>

            {/* Tags */}
            <View style={styles.field}>
              <Text style={styles.label}>
                TAGS{' '}
                <Text style={styles.labelHint}>(COMMA-SEPARATED)</Text>
              </Text>
              <TextInput
                style={styles.input}
                value={tags}
                onChangeText={setTags}
                placeholder="Home, Gre, Youth"
                placeholderTextColor={colors.text3}
                returnKeyType="done"
              />
            </View>

            {/* Action buttons */}
            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.btnCancel} onPress={handleClose}>
                <Text style={styles.btnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnAdd} onPress={handleAdd}>
                <Text style={styles.btnAddText}>Add Task</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  kav: {
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.borderLight,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    maxHeight: '90%',
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: radius.full,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.3,
    marginBottom: spacing.lg,
  },

  // Form
  field: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.text3,
    letterSpacing: 0.8,
    marginBottom: spacing.xs,
  },
  labelHint: {
    fontWeight: '400',
    fontSize: 10,
    letterSpacing: 0.2,
  },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    color: colors.text,
    fontSize: fontSize.base,
    minHeight: 44,
  },
  inputMulti: {
    minHeight: 60,
    paddingTop: 11,
  },
  inputErr: {
    borderColor: colors.urgent,
  },
  errText: {
    fontSize: 11,
    color: colors.urgent,
    marginTop: 4,
  },

  // Priority grid
  priGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  priBtn: {
    flex: 1,
    minWidth: '45%',
    paddingVertical: 10,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.surface2,
  },
  priBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text3,
  },

  // Buttons
  btnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  btnCancel: {
    flex: 1,
    backgroundColor: colors.surface2,
    paddingVertical: 14,
    borderRadius: radius.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  btnCancelText: {
    fontSize: fontSize.base,
    fontWeight: '600',
    color: colors.text2,
  },
  btnAdd: {
    flex: 1.5,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  btnAddText: {
    fontSize: fontSize.base,
    fontWeight: '700',
    color: 'white',
  },
});
