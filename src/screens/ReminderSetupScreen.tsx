import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, Alert, Platform, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { addReminder } from '../db/reminders';
import { getMedicationById } from '../db/medications';
import { requestNotificationPermission, scheduleReminderNotification } from '../notifications/scheduler';
import { TimeSlot } from '../types';

const DAYS      = ['mon','tue','wed','thu','fri','sat','sun'];
const DAY_LABEL: Record<string,string> = { mon:'Mon',tue:'Tue',wed:'Wed',thu:'Thu',fri:'Fri',sat:'Sat',sun:'Sun' };

const SLOT_DEFAULTS: Record<TimeSlot, string> = {
  morning: '08:00', afternoon: '13:00', evening: '18:00', night: '21:00',
};

const SLOT_META: Record<TimeSlot, { label: string; emoji: string; color: string; bg: string; border: string }> = {
  morning:   { label: 'Morning',   emoji: '🌅', color: '#92400E', bg: '#FFFBEB', border: '#FDE68A' },
  afternoon: { label: 'Afternoon', emoji: '☀️',  color: '#075985', bg: '#F0F9FF', border: '#BAE6FD' },
  evening:   { label: 'Evening',   emoji: '🌆', color: '#5B21B6', bg: '#F5F3FF', border: '#DDD6FE' },
  night:     { label: 'Night',     emoji: '🌙', color: '#1E3A5F', bg: '#EFF6FF', border: '#BFDBFE' },
};

function timeStrToDate(t: string): Date {
  const [h, m] = t.split(':').map(Number);
  const d = new Date(); d.setHours(h, m, 0, 0); return d;
}

function dateToTimeStr(d: Date): string {
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}

function formatDisplayTime(t: string): string {
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${String(m).padStart(2,'0')} ${ampm}`;
}

export default function ReminderSetupScreen() {
  const nav    = useNavigation<any>();
  const params = useRoute().params as { medicationId: number; medicationName: string; timeSlots?: TimeSlot[] };
  const initialSlots = params.timeSlots ?? ['morning'];

  const [slotTimes,    setSlotTimes]    = useState<Record<string, string>>(Object.fromEntries(initialSlots.map(s => [s, SLOT_DEFAULTS[s]])));
  const [editingSlot,  setEditingSlot]  = useState<string | null>(null);
  const [showPicker,   setShowPicker]   = useState(false);
  const [pickerDate,   setPickerDate]   = useState(new Date());
  const [selectedDays, setDays]         = useState<string[]>(DAYS);
  const [useExactMode, setUseExactMode] = useState(false);
  const [exactTime,    setExactTime]    = useState(new Date());
  const [showExact,    setShowExact]    = useState(false);

  const toggleDay = (d: string) =>
    setDays(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]);

  const openSlotPicker = (slot: string) => {
    setEditingSlot(slot);
    setPickerDate(timeStrToDate(slotTimes[slot] ?? SLOT_DEFAULTS[slot as TimeSlot]));
    setShowPicker(true);
  };

  const handleSave = async () => {
    if (!selectedDays.length) { Alert.alert('Select days', 'Choose at least one day.'); return; }
    const granted  = await requestNotificationPermission();
    const med      = getMedicationById(params.medicationId);
    const daysStr  = selectedDays.join(',');

    if (useExactMode) {
      const timeStr    = dateToTimeStr(exactTime);
      const reminderId = addReminder(params.medicationId, timeStr, daysStr);
      if (granted) await scheduleReminderNotification({ id: reminderId, medicationId: params.medicationId, time: timeStr, repeatDays: daysStr, isActive: 1 }, params.medicationName, med?.foodTiming ?? 'none');
      Alert.alert('🔔 Reminder Set!', `Reminder at ${formatDisplayTime(timeStr)}.`, [{ text: 'Great!', onPress: () => nav.navigate('Main', { screen: 'Home' }) }]);
    } else {
      for (const [slot, timeStr] of Object.entries(slotTimes)) {
        const reminderId = addReminder(params.medicationId, timeStr, daysStr);
        if (granted) await scheduleReminderNotification({ id: reminderId, medicationId: params.medicationId, time: timeStr, repeatDays: daysStr, isActive: 1 }, params.medicationName, med?.foodTiming ?? 'none');
      }
      const times = Object.values(slotTimes).map(formatDisplayTime).join(', ');
      Alert.alert('🔔 Reminders Set!', `You will be reminded at ${times}.`, [{ text: 'Great!', onPress: () => nav.navigate('Main', { screen: 'Home' }) }]);
    }
  };

  const allSelected = selectedDays.length === DAYS.length;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <View style={styles.banner}>
          <View style={styles.bannerIcon}><Text style={{ fontSize: 26 }}>💊</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerFor}>SETTING REMINDER FOR</Text>
            <Text style={styles.bannerName} numberOfLines={1}>{params.medicationName}</Text>
          </View>
        </View>

        <View style={styles.modeToggle}>
          <TouchableOpacity style={[styles.modeBtn, !useExactMode && styles.modeBtnActive]} onPress={() => setUseExactMode(false)}>
            <Text style={[styles.modeBtnText, !useExactMode && styles.modeBtnTextActive]}>🕐  By Time of Day</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.modeBtn, useExactMode && styles.modeBtnActive]} onPress={() => setUseExactMode(true)}>
            <Text style={[styles.modeBtnText, useExactMode && styles.modeBtnTextActive]}>⏰  Exact Time</Text>
          </TouchableOpacity>
        </View>

        {!useExactMode && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Reminder Times</Text>
            <Text style={styles.cardSub}>Tap a time to adjust it</Text>
            {Object.entries(slotTimes).map(([slot, timeStr], i) => {
              const meta = SLOT_META[slot as TimeSlot];
              return (
                <TouchableOpacity key={slot} style={[styles.slotRow, { backgroundColor: meta.bg, borderColor: meta.border, marginBottom: i < Object.keys(slotTimes).length - 1 ? 10 : 0 }]} onPress={() => openSlotPicker(slot)} activeOpacity={0.8}>
                  <Text style={styles.slotEmoji}>{meta.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.slotLabel, { color: meta.color }]}>{meta.label}</Text>
                  </View>
                  <View style={[styles.slotTimePill, { backgroundColor: meta.color + '18', borderColor: meta.color + '40' }]}>
                    <Text style={[styles.slotTimeText, { color: meta.color }]}>{formatDisplayTime(timeStr)}</Text>
                  </View>
                  <Text style={[styles.slotEdit, { color: meta.color + '80' }]}>✎</Text>
                </TouchableOpacity>
              );
            })}
            {showPicker && editingSlot && (
              <DateTimePicker value={pickerDate} mode="time" is24Hour={false} onChange={(_, selected) => { setShowPicker(Platform.OS === 'ios'); if (selected && editingSlot) setSlotTimes(prev => ({ ...prev, [editingSlot]: dateToTimeStr(selected) })); }} />
            )}
          </View>
        )}

        {useExactMode && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Reminder Time</Text>
            <Text style={styles.cardSub}>When should we alert you?</Text>
            <TouchableOpacity style={styles.timeBlock} onPress={() => setShowExact(true)} activeOpacity={0.8}>
              <Text style={styles.timeDisplay}>{exactTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}</Text>
              <View style={styles.tapChip}><Text style={styles.tapChipText}>✎  Change time</Text></View>
            </TouchableOpacity>
            {showExact && <DateTimePicker value={exactTime} mode="time" is24Hour={false} onChange={(_, selected) => { setShowExact(Platform.OS === 'ios'); if (selected) setExactTime(selected); }} />}
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Repeat On</Text>
          <Text style={styles.cardSub}>Which days should this reminder repeat?</Text>
          <View style={styles.daysRow}>
            {DAYS.map(day => {
              const active  = selectedDays.includes(day);
              const weekend = day === 'sat' || day === 'sun';
              return (
                <TouchableOpacity key={day} style={[styles.dayBtn, active && (weekend ? styles.dayBtnWeekend : styles.dayBtnActive)]} onPress={() => toggleDay(day)} activeOpacity={0.7}>
                  <Text style={[styles.dayText, active && styles.dayTextActive]}>{DAY_LABEL[day]}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.daysFooter}>
            <Text style={styles.daysCount}>
              {selectedDays.length === 0 ? 'No days selected' : selectedDays.length === 7 ? 'Every day' : `${selectedDays.length} day${selectedDays.length > 1 ? 's' : ''} selected`}
            </Text>
            <TouchableOpacity style={styles.selectAllBtn} onPress={() => setDays(allSelected ? [] : [...DAYS])}>
              <Text style={styles.selectAllText}>{allSelected ? 'Deselect all' : 'Select all'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {selectedDays.length > 0 && (
          <View style={styles.summaryCard}>
            <Text style={{ fontSize: 20 }}>🔔</Text>
            <Text style={styles.summaryText}>
              {useExactMode
                ? `Reminder at ${exactTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}`
                : `${Object.keys(slotTimes).length} reminder${Object.keys(slotTimes).length > 1 ? 's' : ''} — ${Object.values(slotTimes).map(formatDisplayTime).join(', ')}`}
              {selectedDays.length === 7 ? ' · every day' : ` · ${selectedDays.map(d => DAY_LABEL[d]).join(', ')}`}
            </Text>
          </View>
        )}

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85}>
          <Text style={styles.saveBtnText}>🔔  Set Reminder</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:         { flex: 1, backgroundColor: '#F8FAFC' },
  scroll:            { padding: 20, paddingBottom: 50 },
  banner:            { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0F172A', borderRadius: 18, padding: 16, marginBottom: 16 },
  bannerIcon:        { width: 50, height: 50, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  bannerFor:         { fontSize: 10, color: 'rgba(255,255,255,0.5)', fontWeight: '700', letterSpacing: 1.2 },
  bannerName:        { fontSize: 18, fontWeight: '800', color: '#FFFFFF', marginTop: 2 },
  modeToggle:        { flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 14, padding: 4, marginBottom: 14 },
  modeBtn:           { flex: 1, paddingVertical: 10, borderRadius: 11, alignItems: 'center' },
  modeBtnActive:     { backgroundColor: '#FFFFFF', shadowColor: '#0F172A', shadowOpacity: 0.08, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6, elevation: 2 },
  modeBtnText:       { fontSize: 13, fontWeight: '600', color: '#94A3B8' },
  modeBtnTextActive: { color: '#0F172A', fontWeight: '700' },
  card:              { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: '#F1F5F9', shadowColor: '#0F172A', shadowOpacity: 0.05, shadowOffset: { width: 0, height: 3 }, shadowRadius: 10, elevation: 2 },
  cardTitle:         { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 2 },
  cardSub:           { fontSize: 12, color: '#9CA3AF', marginBottom: 14 },
  slotRow:           { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1.5, padding: 13 },
  slotEmoji:         { fontSize: 20, marginRight: 12 },
  slotLabel:         { fontSize: 14, fontWeight: '700' },
  slotTimePill:      { borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, marginRight: 8 },
  slotTimeText:      { fontSize: 13, fontWeight: '700' },
  slotEdit:          { fontSize: 16 },
  timeBlock:         { backgroundColor: '#F0F9FF', borderRadius: 18, padding: 28, alignItems: 'center', borderWidth: 1.5, borderColor: '#BFDBFE' },
  timeDisplay:       { fontSize: 50, fontWeight: '800', color: '#1D4ED8', letterSpacing: 1 },
  tapChip:           { marginTop: 12, backgroundColor: '#DBEAFE', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20 },
  tapChipText:       { fontSize: 13, color: '#1D4ED8', fontWeight: '600' },
  daysRow:           { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  dayBtn:            { flex: 1, paddingVertical: 11, borderRadius: 11, borderWidth: 1.5, borderColor: '#E2E8F0', alignItems: 'center', backgroundColor: '#F8FAFC', marginRight: 5 },
  dayBtnActive:      { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  dayBtnWeekend:     { backgroundColor: '#7C3AED', borderColor: '#7C3AED' },
  dayText:           { fontSize: 10, color: '#64748B', fontWeight: '700' },
  dayTextActive:     { color: '#FFFFFF' },
  daysFooter:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  daysCount:         { fontSize: 13, color: '#64748B', fontWeight: '500' },
  selectAllBtn:      { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, backgroundColor: '#F1F5F9' },
  selectAllText:     { fontSize: 13, color: '#0F172A', fontWeight: '700' },
  summaryCard:       { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#F0FDF4', borderRadius: 16, padding: 14, marginBottom: 14, borderWidth: 1.5, borderColor: '#BBF7D0' },
  summaryText:       { flex: 1, fontSize: 13, color: '#065F46', lineHeight: 20, fontWeight: '500', marginLeft: 12 },
  saveBtn:           { backgroundColor: '#0F172A', borderRadius: 18, paddingVertical: 18, alignItems: 'center', shadowColor: '#0F172A', shadowOpacity: 0.3, shadowOffset: { width: 0, height: 8 }, shadowRadius: 16, elevation: 6 },
  saveBtnText:       { fontSize: 17, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.2 },
});