import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { getLogsByDateRange, getWeeklyAdherence } from '../db/logs';
import { DoseLog } from '../types';
import AccountScreen from '../screens/AccountScreen';

const STATUS_META: Record<string, { color: string; bg: string; border: string; label: string; icon: string }> = {
  taken:   { color: '#065F46', bg: '#ECFDF5', border: '#A7F3D0', label: 'Taken',   icon: '✓' },
  skipped: { color: '#92400E', bg: '#FFFBEB', border: '#FDE68A', label: 'Skipped', icon: '⊘' },
  missed:  { color: '#991B1B', bg: '#FEF2F2', border: '#FECACA', label: 'Missed',  icon: '✗' },
};

const FILTERS = ['All', 'Taken', 'Missed', 'Skipped'] as const;
type Filter = typeof FILTERS[number];

function AdherenceRing({ pct, color }: { pct: number; color: string }) {
  return (
    <View style={[ring.wrap, { borderColor: color + '25' }]}>
      <View style={[ring.inner, { borderColor: color }]}>
        <Text style={[ring.pct, { color }]}>{pct}%</Text>
        <Text style={ring.lbl}>adherence</Text>
      </View>
    </View>
  );
}
const ring = StyleSheet.create({
  wrap:  { width: 108, height: 108, borderRadius: 54, borderWidth: 10, alignItems: 'center', justifyContent: 'center' },
  inner: { width: 84,  height: 84,  borderRadius: 42, borderWidth: 3,  alignItems: 'center', justifyContent: 'center' },
  pct:   { fontSize: 22, fontWeight: '800' },
  lbl:   { fontSize: 9, color: '#94A3B8', fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
});

export default function HistoryScreen() {
  const [logs,   setLogs]   = useState<DoseLog[]>([]);
  const [stats,  setStats]  = useState({ taken: 0, missed: 0, skipped: 0 });
  const [filter, setFilter] = useState<Filter>('All');

  useFocusEffect(useCallback(() => {
    const today   = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    setLogs(getLogsByDateRange(weekAgo, today));
    setStats(getWeeklyAdherence());
  }, []));

  const total     = stats.taken + stats.missed + stats.skipped;
  const adherence = total > 0 ? Math.round((stats.taken / total) * 100) : 0;
  const adherenceColor = adherence >= 80 ? '#059669' : adherence >= 50 ? '#D97706' : '#DC2626';

  const filteredLogs = filter === 'All' ? logs : logs.filter(l => l.status === filter.toLowerCase());

  const statItems = [
    { key: 'taken',   count: stats.taken,   ...STATUS_META.taken   },
    { key: 'missed',  count: stats.missed,  ...STATUS_META.missed  },
    { key: 'skipped', count: stats.skipped, ...STATUS_META.skipped },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>History</Text>
          <Text style={styles.sub}>Your last 7 days</Text>
        </View>
        <View style={styles.weekBadge}>
          <Text style={styles.weekBadgeText}>7 days</Text>
        </View>
      </View>

      <FlatList
        data={filteredLogs}
        keyExtractor={item => String(item.id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        ListHeaderComponent={() => (
          <>
            <View style={styles.heroCard}>
              <AdherenceRing pct={adherence} color={adherenceColor} />
              <View style={styles.heroDivider} />
              <View style={styles.heroStats}>
                {statItems.map(s => (
                  <View key={s.key} style={[styles.statRow, { backgroundColor: s.bg, borderColor: s.border, marginBottom: 8 }]}>
                    <View style={[styles.statIcon, { backgroundColor: s.color + '18' }]}>
                      <Text style={[styles.statIconText, { color: s.color }]}>{s.icon}</Text>
                    </View>
                    <Text style={[styles.statLabel, { color: s.color }]}>{s.label}</Text>
                    <Text style={[styles.statNum, { color: s.color }]}>{s.count}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={[styles.motiveCard, { backgroundColor: adherenceColor + '10', borderColor: adherenceColor + '30' }]}>
              <Text style={{ fontSize: 18 }}>{adherence >= 80 ? '🏆' : adherence >= 50 ? '💪' : '⚡'}</Text>
              <Text style={[styles.motiveText, { color: adherenceColor }]}>
                {adherence >= 80 ? 'Outstanding! Keep up the great work.' : adherence >= 50 ? 'Good progress — stay consistent!' : "Let's improve this week. You've got this!"}
              </Text>
            </View>

            <View style={styles.filterRow}>
              {FILTERS.map(f => (
                <TouchableOpacity key={f} style={[styles.filterChip, filter === f && styles.filterChipActive, { marginRight: 8 }]} onPress={() => setFilter(f)} activeOpacity={0.7}>
                  <Text style={[styles.filterChipText, filter === f && styles.filterChipTextActive]}>{f}</Text>
                </TouchableOpacity>
              ))}
              <View style={styles.filterCount}>
                <Text style={styles.filterCountText}>{filteredLogs.length}</Text>
              </View>
            </View>
          </>
        )}
        renderItem={({ item }) => {
          const cfg = STATUS_META[item.status] ?? STATUS_META.missed;
          const dt  = new Date(item.loggedAt);
          return (
            <View style={[styles.logCard, { borderLeftColor: cfg.color }]}>
              <View style={[styles.logDot, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
                <Text style={[styles.logDotIcon, { color: cfg.color }]}>{cfg.icon}</Text>
              </View>
              <View style={styles.logBody}>
                <Text style={styles.logName}>{item.medicationName}</Text>
                <Text style={styles.logTime}>
                  {dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}{'  ·  '}{dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                </Text>
              </View>
              <View style={[styles.logBadge, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
                <Text style={[styles.logBadgeText, { color: cfg.color }]}>{cfg.label}</Text>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <View style={styles.emptyBox}><Text style={{ fontSize: 38 }}>📋</Text></View>
            <Text style={styles.emptyTitle}>{filter === 'All' ? 'No history yet' : `No ${filter.toLowerCase()} doses`}</Text>
            <Text style={styles.emptyHint}>{filter === 'All' ? "Mark doses from the Home screen\nand they'll appear here" : 'Switch filter to see other logs'}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:         { flex: 1, backgroundColor: '#F8FAFC' },
  header:            { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 },
  title:             { fontSize: 28, fontWeight: '800', color: '#0F172A', letterSpacing: -0.5 },
  sub:               { fontSize: 13, color: '#64748B', marginTop: 2 },
  weekBadge:         { backgroundColor: '#0F172A', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  weekBadgeText:     { fontSize: 12, color: '#FFFFFF', fontWeight: '600' },
  list:              { paddingHorizontal: 16, paddingBottom: 32 },
  heroCard:          { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 20, flexDirection: 'row', alignItems: 'center', marginBottom: 12, borderWidth: 1, borderColor: '#F1F5F9', shadowColor: '#0F172A', shadowOpacity: 0.07, shadowOffset: { width: 0, height: 5 }, shadowRadius: 14, elevation: 3 },
  heroDivider:       { width: 1, backgroundColor: '#F1F5F9', alignSelf: 'stretch', marginHorizontal: 16 },
  heroStats:         { flex: 1 },
  statRow:           { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 10, borderWidth: 1 },
  statIcon:          { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  statIconText:      { fontSize: 13, fontWeight: '800' },
  statLabel:         { flex: 1, fontSize: 13, fontWeight: '600' },
  statNum:           { fontSize: 20, fontWeight: '800' },
  motiveCard:        { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 14, marginBottom: 14, borderWidth: 1 },
  motiveText:        { flex: 1, fontSize: 13, fontWeight: '600', lineHeight: 19, marginLeft: 10 },
  filterRow:         { flexDirection: 'row', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' },
  filterChip:        { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#F1F5F9', borderWidth: 1.5, borderColor: '#E2E8F0', marginBottom: 8 },
  filterChipActive:  { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  filterChipText:    { fontSize: 13, fontWeight: '600', color: '#64748B' },
  filterChipTextActive: { color: '#FFFFFF' },
  filterCount:       { backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, marginBottom: 8 },
  filterCountText:   { fontSize: 12, color: '#64748B', fontWeight: '600' },
  logCard:           { backgroundColor: '#FFFFFF', borderRadius: 16, flexDirection: 'row', alignItems: 'center', padding: 13, borderWidth: 1, borderColor: '#F1F5F9', borderLeftWidth: 4, marginBottom: 10, shadowColor: '#000', shadowOpacity: 0.03, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6, elevation: 1 },
  logDot:            { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 1, marginRight: 12 },
  logDotIcon:        { fontSize: 15, fontWeight: '800' },
  logBody:           { flex: 1 },
  logName:           { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  logTime:           { fontSize: 11, color: '#94A3B8', marginTop: 3 },
  logBadge:          { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, borderWidth: 1 },
  logBadgeText:      { fontSize: 11, fontWeight: '700' },
  empty:             { alignItems: 'center', marginTop: 50, paddingHorizontal: 40 },
  emptyBox:          { width: 80, height: 80, borderRadius: 40, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', marginBottom: 14, borderWidth: 2, borderColor: '#E2E8F0' },
  emptyTitle:        { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 8 },
  emptyHint:         { fontSize: 14, color: '#64748B', textAlign: 'center', lineHeight: 22 },
});