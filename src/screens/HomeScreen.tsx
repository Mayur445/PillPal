import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, RefreshControl, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { getAllMedications, deleteMedication } from '../db/medications';
import { getRemindersByMedication, getReminderIdsForMedication, deleteRemindersByMedication } from '../db/reminders';
import { logDose, getTodaysLogs, getStreakDays } from '../db/logs';
import { Medication, DoseLog } from '../types';
import { cancelNotificationsForReminders } from '../notifications/scheduler';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return { text: 'Good Morning',   emoji: '☀️' };
  if (h < 17) return { text: 'Good Afternoon', emoji: '🌤️' };
  if (h < 21) return { text: 'Good Evening',   emoji: '🌆' };
  return            { text: 'Good Night',      emoji: '🌙' };
}

const SLOT_ORDER = ['morning', 'afternoon', 'evening', 'night'];
const SLOT_META: Record<string, { label: string; emoji: string; color: string; bg: string; time: string }> = {
  morning:   { label: 'Morning',   emoji: '🌅', color: '#92400E', bg: '#FFFBEB', time: '6–10 AM'  },
  afternoon: { label: 'Afternoon', emoji: '☀️',  color: '#075985', bg: '#F0F9FF', time: '12–3 PM'  },
  evening:   { label: 'Evening',   emoji: '🌆', color: '#5B21B6', bg: '#F5F3FF', time: '6–9 PM'   },
  night:     { label: 'Night',     emoji: '🌙', color: '#1E3A5F', bg: '#EFF6FF', time: '9–11 PM'  },
};

const FOOD_META: Record<string, { label: string; color: string; bg: string }> = {
  before: { label: 'Before food', color: '#92400E', bg: '#FEF3C7' },
  after:  { label: 'After food',  color: '#1D4ED8', bg: '#DBEAFE' },
  with:   { label: 'With food',   color: '#065F46', bg: '#D1FAE5' },
  none:   { label: '',            color: '',        bg: ''        },
};

const TYPE_EMOJI: Record<string, string> = {
  tablet: '💊', capsule: '💉', syrup: '🥄', drops: '💧', injection: '🩺',
};

export default function HomeScreen() {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [todaysLogs,  setTodaysLogs]  = useState<DoseLog[]>([]);
  const [streak,      setStreak]      = useState(0);
  const [refreshing,  setRefreshing]  = useState(false);
    const navigation = useNavigation<any>();

  const loadData = useCallback(() => {
    setMedications(getAllMedications());
    setTodaysLogs(getTodaysLogs());
    setStreak(getStreakDays());
  }, []);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
    setRefreshing(false);
  }, [loadData]);

  const handleDose = (med: Medication, status: 'taken' | 'skipped') => {
    const reminders  = getRemindersByMedication(med.id);
    const reminderId = reminders[0]?.id ?? 0;
    logDose(reminderId, med.id, med.name, status);
    loadData();
  };

  const confirmDelete = (med: Medication) => {
    Alert.alert(
      `Delete ${med.name}?`,
      'Its reminders will be removed. Past history is kept.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const ids = getReminderIdsForMedication(med.id);
            await cancelNotificationsForReminders(ids);
            deleteRemindersByMedication(med.id);
            deleteMedication(med.id);
            loadData();
          },
        },
      ],
    );
  };

    const openMenu = (med: Medication) => {
    Alert.alert(med.name, 'What would you like to do?', [
      { text: 'Edit', onPress: () => navigation.navigate('EditMedication', { medication: med }) },
      { text: 'Delete', style: 'destructive', onPress: () => confirmDelete(med) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const isDoneToday = (id: number) =>
    todaysLogs.some(l => l.medicationId === id && l.status === 'taken');

  const takenCount  = medications.filter(m => isDoneToday(m.id)).length;
  const remaining   = medications.length - takenCount;
  const progressPct = medications.length > 0 ? (takenCount / medications.length) * 100 : 0;
  const greeting    = getGreeting();

  const grouped = SLOT_ORDER.reduce<Record<string, Medication[]>>((acc, slot) => {
    const meds = medications.filter(m =>
      (m.timeSlots || 'morning').split(',').includes(slot)
    );
    if (meds.length > 0) acc[slot] = meds;
    return acc;
  }, {});

  const renderMedCard = (item: Medication) => {
    const done = isDoneToday(item.id);
    const food = FOOD_META[item.foodTiming] ?? FOOD_META.none;
    const low  = item.quantity > 0 && item.quantity <= item.refillAt;
    const icon = TYPE_EMOJI[item.type] ?? '💊';

    return (
      <View key={item.id} style={[styles.card, done && styles.cardDone]}>
        <View style={[styles.cardAccentBar, { backgroundColor: done ? '#2DD4BF' : '#0F172A' }]} />
        <View style={styles.cardLeft}>
          <View style={[styles.medIconBox, { backgroundColor: done ? '#CCFBF1' : '#F1F5F9' }]}>
            <Text style={styles.medIcon}>{icon}</Text>
          </View>
        </View>
        <View style={styles.cardBody}>
          <View style={styles.cardTopRow}>
            <Text style={[styles.medName, done && styles.medNameDone]} numberOfLines={1}>
              {item.name}
            </Text>
            {done
              ? <View style={styles.doneBadge}><Text style={styles.doneBadgeText}>✓ Done</Text></View>
              : <View style={styles.pendingDot} />
            }
            <TouchableOpacity onPress={() => openMenu(item)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <Text style={{ fontSize: 22, color: '#64748B', marginLeft: 10 }}>⋯</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.dosageRow}>
            {item.dosage}
            {item.timesPerDay > 1
              ? <Text style={styles.timesChip}>{'  ·  '}{item.timesPerDay}× daily</Text>
              : null}
          </Text>
          <View style={styles.tagRow}>
            {food.label ? (
              <View style={[styles.tag, { backgroundColor: food.bg, marginRight: 6 }]}>
                <Text style={[styles.tagText, { color: food.color }]}>{food.label}</Text>
              </View>
            ) : null}
            {item.notes ? (
              <View style={[styles.tagNotes, { marginRight: 6 }]}>
                <Text style={styles.tagNotesText} numberOfLines={1}>📝 {item.notes}</Text>
              </View>
            ) : null}
            {low ? (
              <View style={styles.tagLow}>
                <Text style={styles.tagLowText}>⚠ {item.quantity} left</Text>
              </View>
            ) : null}
          </View>
          {!done && (
            <View style={styles.actions}>
              <TouchableOpacity style={styles.btnTaken} onPress={() => handleDose(item, 'taken')} activeOpacity={0.82}>
                <Text style={styles.btnTakenText}>✓  Mark as Taken</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnSkip} onPress={() => handleDose(item, 'skipped')} activeOpacity={0.7}>
                <Text style={styles.btnSkipText}>Skip</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderContent = () => {
    if (medications.length === 0) {
      return (
        <View style={styles.empty}>
          <View style={styles.emptyCircle}>
            <Text style={{ fontSize: 52 }}>💊</Text>
          </View>
          <Text style={styles.emptyTitle}>No medications yet</Text>
          <Text style={styles.emptyHint}>
            Tap the <Text style={styles.emptyAccent}>+</Text> tab below to get started
          </Text>
        </View>
      );
    }
    if (Object.keys(grouped).length === 0) {
      return medications.map(m => renderMedCard(m));
    }
    return SLOT_ORDER.filter(s => grouped[s]).map(slot => {
      const meta  = SLOT_META[slot];
      const meds  = grouped[slot];
      const doneN = meds.filter(m => isDoneToday(m.id)).length;
      return (
        <View key={slot} style={styles.slotGroup}>
          <View style={[styles.slotHeader, { backgroundColor: meta.bg }]}>
            <Text style={styles.slotEmoji}>{meta.emoji}</Text>
            <View style={styles.slotHeaderText}>
              <Text style={[styles.slotLabel, { color: meta.color }]}>{meta.label}</Text>
              <Text style={[styles.slotTime, { color: meta.color + '99' }]}>{meta.time}</Text>
            </View>
            <View style={[styles.slotPill, { borderColor: meta.color + '40' }]}>
              <Text style={[styles.slotPillText, { color: meta.color }]}>{doneN}/{meds.length}</Text>
            </View>
          </View>
          {meds.map(m => renderMedCard(m))}
        </View>
      );
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greetingLine}>{greeting.emoji}  {greeting.text}</Text>
            <Text style={styles.headerTitle}>Your Medications</Text>
          </View>
          <View style={styles.headerRight}>
            {streak > 0 && (
              <View style={styles.streakBadge}>
                <Text style={styles.streakFire}>🔥</Text>
                <Text style={styles.streakNum}>{streak}</Text>
              </View>
            )}
            <View style={styles.datePill}>
              <Text style={styles.dateDay}>{new Date().toLocaleDateString('en-IN', { day: 'numeric' })}</Text>
              <Text style={styles.dateMon}>{new Date().toLocaleDateString('en-IN', { month: 'short' }).toUpperCase()}</Text>
            </View>
          </View>
        </View>

        {medications.length > 0 && (
          <View style={styles.progressCard}>
            <View style={styles.progressRow}>
              <View>
                <Text style={styles.progressBig}>{takenCount}</Text>
                <Text style={styles.progressSub}>of {medications.length} taken</Text>
              </View>
              <View style={styles.progressCenter}>
                <Text style={styles.progressPct}>{Math.round(progressPct)}%</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.progressStatus}>
                  {remaining > 0 ? `${remaining} remaining` : 'All done! 🎉'}
                </Text>
                {streak > 0 && <Text style={styles.progressStreak}>🔥 {streak} day streak</Text>}
              </View>
            </View>
            <View style={styles.track}>
              <View style={[styles.trackFill, { width: `${progressPct}%` as any }]} />
            </View>
          </View>
        )}
      </View>

      <FlatList
        data={[1]}
        keyExtractor={() => 'c'}
        renderItem={() => <View style={styles.inner}>{renderContent()}</View>}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#2DD4BF"
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: '#F8FAFC' },
  header:         { backgroundColor: '#0F172A', paddingHorizontal: 22, paddingTop: 8, paddingBottom: 26 },
  headerTop:      { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 18 },
  greetingLine:   { fontSize: 13, color: 'rgba(255,255,255,0.55)', fontWeight: '500' },
  headerTitle:    { fontSize: 26, fontWeight: '800', color: '#FFFFFF', marginTop: 2, letterSpacing: -0.5 },
  headerRight:    { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  streakBadge:    { backgroundColor: '#FEF3C7', borderRadius: 20, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 4, marginRight: 8 },
  streakFire:     { fontSize: 13 },
  streakNum:      { fontSize: 13, fontWeight: '800', color: '#92400E', marginLeft: 3 },
  datePill:       { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, paddingHorizontal: 11, paddingVertical: 6, alignItems: 'center' },
  dateDay:        { fontSize: 19, fontWeight: '800', color: '#FFFFFF', lineHeight: 21 },
  dateMon:        { fontSize: 9, fontWeight: '700', color: 'rgba(255,255,255,0.55)', letterSpacing: 1.5 },
  progressCard:   { backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  progressRow:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  progressBig:    { fontSize: 34, fontWeight: '800', color: '#FFFFFF', lineHeight: 36 },
  progressSub:    { fontSize: 11, color: 'rgba(255,255,255,0.55)', fontWeight: '500' },
  progressCenter: { alignItems: 'center' },
  progressPct:    { fontSize: 28, fontWeight: '800', color: '#2DD4BF' },
  progressStatus: { fontSize: 12, color: 'rgba(255,255,255,0.7)', fontWeight: '600' },
  progressStreak: { fontSize: 11, color: '#FCD34D', marginTop: 2 },
  track:          { height: 6, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 3, overflow: 'hidden' },
  trackFill:      { height: 6, backgroundColor: '#2DD4BF', borderRadius: 3 },
  list:           { paddingBottom: 32 },
  inner:          { paddingHorizontal: 16, paddingTop: 16 },
  slotGroup:      { marginBottom: 20 },
  slotHeader:     { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 12, marginBottom: 10 },
  slotEmoji:      { fontSize: 20, marginRight: 10 },
  slotHeaderText: { flex: 1 },
  slotLabel:      { fontSize: 14, fontWeight: '800' },
  slotTime:       { fontSize: 11, fontWeight: '500', marginTop: 1 },
  slotPill:       { borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 },
  slotPillText:   { fontSize: 12, fontWeight: '700' },
  card:           { backgroundColor: '#FFFFFF', borderRadius: 18, flexDirection: 'row', marginBottom: 10, overflow: 'hidden', shadowColor: '#0F172A', shadowOpacity: 0.06, shadowOffset: { width: 0, height: 3 }, shadowRadius: 10, elevation: 2 },
  cardDone:       { opacity: 0.6 },
  cardAccentBar:  { width: 4 },
  cardLeft:       { width: 60, alignItems: 'center', paddingTop: 16 },
  medIconBox:     { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  medIcon:        { fontSize: 21 },
  cardBody:       { flex: 1, paddingTop: 14, paddingRight: 14, paddingBottom: 14 },
  cardTopRow:     { flexDirection: 'row', alignItems: 'center', marginBottom: 3 },
  medName:        { flex: 1, fontSize: 16, fontWeight: '700', color: '#0F172A', letterSpacing: -0.2 },
  medNameDone:    { color: '#94A3B8' },
  doneBadge:      { backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  doneBadgeText:  { fontSize: 11, color: '#166534', fontWeight: '700' },
  pendingDot:     { width: 7, height: 7, borderRadius: 4, backgroundColor: '#F59E0B' },
  dosageRow:      { fontSize: 13, color: '#64748B', marginBottom: 8 },
  timesChip:      { fontSize: 12, color: '#94A3B8' },
  tagRow:         { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
  tag:            { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, marginBottom: 4 },
  tagText:        { fontSize: 11, fontWeight: '600' },
  tagNotes:       { backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, maxWidth: 160, marginBottom: 4 },
  tagNotesText:   { fontSize: 11, color: '#475569', fontWeight: '500' },
  tagLow:         { backgroundColor: '#FEE2E2', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, marginBottom: 4 },
  tagLowText:     { fontSize: 11, color: '#991B1B', fontWeight: '700' },
  actions:        { flexDirection: 'row' },
  btnTaken:       { flex: 3, backgroundColor: '#0F172A', paddingVertical: 11, borderRadius: 11, alignItems: 'center', marginRight: 8 },
  btnTakenText:   { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  btnSkip:        { flex: 1, paddingVertical: 11, borderRadius: 11, alignItems: 'center', borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' },
  btnSkipText:    { color: '#64748B', fontSize: 13, fontWeight: '600' },
  empty:          { alignItems: 'center', marginTop: 80, paddingHorizontal: 40 },
  emptyCircle:    { width: 110, height: 110, borderRadius: 55, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', marginBottom: 20, borderWidth: 2, borderColor: '#E2E8F0' },
  emptyTitle:     { fontSize: 20, fontWeight: '800', color: '#0F172A', marginBottom: 10 },
  emptyHint:      { fontSize: 14, color: '#64748B', textAlign: 'center', lineHeight: 22 },
  emptyAccent:    { color: '#14B8A6', fontWeight: '800' },
});