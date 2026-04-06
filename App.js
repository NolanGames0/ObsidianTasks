import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseMarkdown } from './src/parser';
import HomeScreen from './src/screens/HomeScreen';
import { colors } from './src/theme';

const CACHE_KEY = '@obsidian_tasks_v1';

export default function App() {
  const [rawLines, setRawLines] = useState(null);
  const [parsed, setParsed] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore cached file content on launch
  useEffect(() => {
    AsyncStorage.getItem(CACHE_KEY)
      .then((cached) => {
        if (cached) {
          const p = parseMarkdown(cached);
          setRawLines(p.lines);
          setParsed(p);
        }
      })
      .catch(console.warn)
      .finally(() => setIsLoading(false));
  }, []);

  // Called whenever tasks change — re-parses and caches
  const handleUpdate = useCallback((newLines) => {
    const content = newLines.join('\n');
    const p = parseMarkdown(content);
    setRawLines(p.lines);
    setParsed(p);
    AsyncStorage.setItem(CACHE_KEY, content).catch(console.warn);
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor={colors.bg} />
      <View style={styles.root}>
        <HomeScreen
          rawLines={rawLines}
          parsed={parsed}
          isLoading={isLoading}
          onUpdate={handleUpdate}
        />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
