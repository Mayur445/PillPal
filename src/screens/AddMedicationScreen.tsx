import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { addMedication, updateMedication } from '../db/medications';
import { Medication, FoodTiming, MedType, TimeSlot } from '../types';

const MED_TYPES: { label: string; value: MedType; emoji: string; color: string; bg: string }[] = [
  { label: 'Tablet',    value: 'tablet',    emoji: '💊', color: '#1D4ED8', bg: '#EFF6FF' },
  { label: 'Capsule',   value: 'capsule',   emoji: '💉', color: '#7C3AED', bg: '#F5F3FF' },
  { label: 'Syrup',     value: 'syrup',     emoji: '🥄', color: '#047857', bg: '#ECFDF5' },
  { label: 'Drops',     value: 'drops',     emoji: '💧', color: '#0369A1', bg: '#F0F9FF' },
  { label: 'Injection', value: 'injection', emoji: '🩺', color: '#9D174D', bg: '#FDF2F8' },
];

const FOOD_OPTIONS: { label: string; value: FoodTiming; hint: string; color: string; bg: string; border: string; emoji: string }[] = [
  { label: 'No preference', value: 'none',   hint: "Timing doesn't matter",   color: '#475569', bg: '#F8FAFC', border: '#E2E8F0', emoji: '⚪' },
  { label: 'Before food',   value: 'before', hint: 'On an empty stomach',      color: '#92400E', bg: '#FFFBEB', border: '#FDE68A', emoji: '🌅' },
  { label: 'After food',    value: 'after',  hint: 'After finishing your meal',color: '#1D4ED8', bg: '#EFF6FF', border: '#BFDBFE', emoji: '🍽️' },
  { label: 'With food',     value: 'with',   hint: 'While eating',             color: '#065F46', bg: '#ECFDF5', border: '#A7F3D0', emoji: '🥗' },
];

const TIMES_OPTIONS = [
  { label: '1×', value: 1, hint: 'Once'   },
  { label: '2×', value: 2, hint: 'Twice'  },
  { label: '3×', value: 3, hint: 'Thrice' },
  { label: '4×', value: 4, hint: '4/day'  },
];

const TIME_SLOTS: { label: string; value: TimeSlot; emoji: string; time: string; color: string; bg: string; border: string }[] = [
  { label: 'Morning',   value: 'morning',   emoji: '🌅', time: '6–10 AM',  color: '#92400E', bg: '#FFFBEB', border: '#FDE68A' },
  { label: 'Afternoon', value: 'afternoon', emoji: '☀️',  time: '12–3 PM',  color: '#075985', bg: '#F0F9FF', border: '#BAE6FD' },
  { label: 'Evening',   value: 'evening',   emoji: '🌆', time: '6–9 PM',   color: '#5B21B6', bg: '#F5F3FF', border: '#DDD6FE' },
  { label: 'Night',     value: 'night',     emoji: '🌙', time: '9–11 PM',  color: '#1E3A5F', bg: '#EFF6FF', border: '#BFDBFE' },
];

function suggestSlots(count: number): TimeSlot[] {
  if (count === 1) return ['morning'];
  if (count === 2) return ['morning', 'night'];
  if (count === 3) return ['morning', 'afternoon', 'night'];
  return ['morning', 'afternoon', 'evening', 'night'];
}

function formatDate(d: Date): string {
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function toISODate(d: Date): string {
  return d.toISOString().split('T')[0];
}

function SectionHeader({ emoji, bg, title, hint, req }: {
  emoji: string; bg: string; title: string; hint: string; req?: boolean;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={[styles.sectionIconBox, { backgroundColor: bg }]}>
        <Text style={styles.sectionEmoji}>{emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>
          {title}{req ? <Text style={styles.req}> *</Text> : null}
        </Text>
        <Text style={styles.sectionHint}>{hint}</Text>
      </View>
    </View>
  );
}

export default function AddMedicationScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const editing: Medication | undefined = route.params?.medication;

  const [name,       setName]       = useState(editing?.name ?? '');
  const [dosage,     setDosage]     = useState(editing?.dosage ?? '');
  const [medType,    setMedType]    = useState<MedType>((editing?.type as MedType) ?? 'tablet');
  const [food,       setFood]       = useState<FoodTiming>((editing?.foodTiming as FoodTiming) ?? 'none');
  const [timesPerDay,setTimes]      = useState(editing?.timesPerDay ?? 1);
  const [slots,      setSlots]      = useState<TimeSlot[]>(
    editing?.timeSlots ? (editing.timeSlots.split(',') as TimeSlot[]) : ['morning']
  );
  const [quantity,   setQuantity]   = useState(editing && editing.quantity > 0 ? String(editing.quantity) : '');
  const [refillAt,   setRefillAt]   = useState(editing ? String(editing.refillAt) : '');
  const [notes,      setNotes]      = useState(editing?.notes ?? '');
  const [doctorName, setDoctorName] = useState(editing?.doctorName ?? '');
  const [startDate,  setStartDate]  = useState<Date | null>(editing?.startDate ? new Date(editing.startDate) : null);
  const [endDate,    setEndDate]    = useState<Date | null>(editing?.endDate ? new Date(editing.endDate) : null);
  const [showStart,  setShowStart]  = useState(false);
  const [showEnd,    setShowEnd]    = useState(false);
  const [nameErr,    setNameErr]    = useState('');
  const [dosageErr,  setDosageErr]  = useState('');

  const toggleSlot = (s: TimeSlot) => {
    setSlots(prev =>
      prev.includes(s) ? (prev.length > 1 ? prev.filter(x => x !== s) : prev) : [...prev, s]
    );
  };

  const handleTimesChange = (n: number) => {
    setTimes(n);
    setSlots(suggestSlots(n));
  };

  const smartRefill = () => {
    const qty = parseInt(quantity);
    if (qty > 0 && timesPerDay > 0) {
      const days = Math.floor(qty / timesPerDay);
      const threshold = Math.max(timesPerDay * 2, Math.floor(days * 0.1));
      setRefillAt(String(threshold));
    }
  };

  const validate = () => {
    let ok = true;
    if (!name.trim())   { setNameErr('Medication name is required');  ok = false; } else setNameErr('');
    if (!dosage.trim()) { setDosageErr('Dosage is required'); ok = false; }         else setDosageErr('');
    return ok;
  };

  const handleSave = () => {
    if (!validate()) return;

    if (editing) {
      updateMedication(
        editing.id, name.trim(), dosage.trim(), food, timesPerDay,
        parseInt(quantity) || 0, parseInt(refillAt) || 5,
        medType, slots.join(','),
        startDate ? toISODate(startDate) : null,
        endDate   ? toISODate(endDate)   : null,
        notes.trim(), doctorName.trim(),
      );
      Alert.alert('✓ Updated!', `${name.trim()} has been updated.`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
      return;
    }

    const medId = addMedication(
      name.trim(), dosage.trim(), food, timesPerDay,
      parseInt(quantity) || 0, parseInt(refillAt) || 5,
      medType, slots.join(','),
      startDate ? toISODate(startDate) : null,
      endDate   ? toISODate(endDate)   : null,
      notes.trim(), doctorName.trim(),
    );
    Alert.alert('✓ Saved!', `${name.trim()} has been added.`, [
      { text: '+ Set Reminder', onPress: () => navigation.navigate('ReminderSetup', { medicationId: medId, medicationName: name.trim(), timeSlots: slots }) },
      { text: 'Done', onPress: () => { navigation.navigate('Home'); resetForm(); } },
    ]);
  };

  const resetForm = () => {
    setName(''); setDosage(''); setMedType('tablet'); setFood('none');
    setTimes(1); setSlots(['morning']); setQuantity(''); setRefillAt('');
    setNotes(''); setDoctorName(''); setStartDate(null); setEndDate(null);
    setNameErr(''); setDosageErr('');
  };

  return (
    <SafeAreaView style={styles.container} edges={editing ? [] : ['top']}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>{editing ? 'Edit Medication' : 'Add Medication'}</Text>
          <Text style={styles.pageSub}>Fill in the details — takes under a minute</Text>
        </View>

        {/* Type */}
        <View style={styles.section}>
          <SectionHeader emoji="🏷️" bg="#F5F3FF" title="Medication Type" hint="What form does it come in?" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.typeRow}>
              {MED_TYPES.map((t, i) => {
                const active = medType === t.value;
                return (
                  <TouchableOpacity key={t.value} style={[styles.typeBtn, { marginRight: i < MED_TYPES.length - 1 ? 9 : 0 }, active && { backgroundColor: t.bg, borderColor: t.color }]} onPress={() => setMedType(t.value)} activeOpacity={0.75}>
                    <Text style={styles.typeEmoji}>{t.emoji}</Text>
                    <Text style={[styles.typeLabel, active && { color: t.color }]}>{t.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </View>

        {/* Name */}
        <View style={styles.section}>
          <SectionHeader emoji="💊" bg="#EFF6FF" title="Medication Name" hint="As written on the strip or bottle" req />
          <TextInput style={[styles.input, nameErr ? styles.inputErr : null]} placeholder="e.g. Metformin, Paracetamol" value={name} onChangeText={t => { setName(t); if (t) setNameErr(''); }} autoCapitalize="words" placeholderTextColor="#9CA3AF" />
          {nameErr ? <Text style={styles.errText}>{nameErr}</Text> : null}
        </View>

        {/* Dosage */}
        <View style={styles.section}>
          <SectionHeader emoji="⚖️" bg="#ECFDF5" title="Dosage" hint="Amount per dose" req />
          <TextInput style={[styles.input, dosageErr ? styles.inputErr : null]} placeholder="e.g. 500mg · 1 tablet · 5ml" value={dosage} onChangeText={t => { setDosage(t); if (t) setDosageErr(''); }} placeholderTextColor="#9CA3AF" />
          {dosageErr ? <Text style={styles.errText}>{dosageErr}</Text> : null}
        </View>

        {/* Times per day */}
        <View style={styles.section}>
          <SectionHeader emoji="🔢" bg="#FFFBEB" title="Times per Day" hint="How many doses daily" />
          <View style={styles.timesRow}>
            {TIMES_OPTIONS.map((opt, i) => {
              const active = timesPerDay === opt.value;
              return (
                <TouchableOpacity key={opt.value} style={[styles.timeBtn, { marginRight: i < TIMES_OPTIONS.length - 1 ? 9 : 0 }, active && styles.timeBtnActive]} onPress={() => handleTimesChange(opt.value)} activeOpacity={0.75}>
                  <Text style={[styles.timeBtnMain, active && styles.timeBtnMainActive]}>{opt.label}</Text>
                  <Text style={[styles.timeBtnSub,  active && styles.timeBtnSubActive]}>{opt.hint}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Time slots */}
        <View style={styles.section}>
          <SectionHeader emoji="🕐" bg="#F0F9FF" title="Time of Day" hint="When do you take this? (tap to select)" />
          <View>
            {TIME_SLOTS.map((s, i) => {
              const active = slots.includes(s.value);
              return (
                <TouchableOpacity key={s.value} style={[styles.slotBtn, { marginBottom: i < TIME_SLOTS.length - 1 ? 9 : 0 }, active && { backgroundColor: s.bg, borderColor: s.border }]} onPress={() => toggleSlot(s.value)} activeOpacity={0.75}>
                  <Text style={styles.slotEmoji}>{s.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.slotLabel, active && { color: s.color }]}>{s.label}</Text>
                    <Text style={[styles.slotTime, active && { color: s.color + '99' }]}>{s.time}</Text>
                  </View>
                  {active && (
                    <View style={[styles.slotCheck, { backgroundColor: s.color }]}>
                      <Text style={styles.slotCheckText}>✓</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={styles.slotHint}>💡 Suggested for {timesPerDay}× daily: {suggestSlots(timesPerDay).join(', ')}</Text>
        </View>

        {/* Food timing */}
        <View style={styles.section}>
          <SectionHeader emoji="🍽️" bg="#FFF7ED" title="When to Take" hint="Food timing as prescribed" />
          <View style={styles.foodGrid}>
            {FOOD_OPTIONS.map(opt => {
              const active = food === opt.value;
              return (
                <TouchableOpacity key={opt.value} style={[styles.foodBtn, active && { backgroundColor: opt.bg, borderColor: opt.border }]} onPress={() => setFood(opt.value)} activeOpacity={0.75}>
                  <Text style={styles.foodEmoji}>{opt.emoji}</Text>
                  <Text style={[styles.foodLabel, active && { color: opt.color }]}>{opt.label}</Text>
                  <Text style={[styles.foodHint, active && { color: opt.color, opacity: 0.7 }]}>{opt.hint}</Text>
                  {active && <View style={[styles.foodCheck, { backgroundColor: opt.color }]}><Text style={styles.foodCheckText}>✓</Text></View>}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Stock */}
        <View style={styles.section}>
          <SectionHeader emoji="📦" bg="#ECFDF5" title="Stock & Refill Alert" hint="Track tablets and get low-stock warnings" />
          <View style={styles.stockRow}>
            <View style={styles.stockField}>
              <Text style={styles.stockLabel}>Current quantity</Text>
              <TextInput style={styles.stockInput} placeholder="30" value={quantity} onChangeText={setQuantity} keyboardType="numeric" placeholderTextColor="#9CA3AF" onBlur={() => { if (!editing) smartRefill(); }} />
              <Text style={styles.stockUnit}>tablets</Text>
            </View>
            <View style={styles.stockDivider} />
            <View style={styles.stockField}>
              <Text style={styles.stockLabel}>Alert when below</Text>
              <TextInput style={styles.stockInput} placeholder="5" value={refillAt} onChangeText={setRefillAt} keyboardType="numeric" placeholderTextColor="#9CA3AF" />
              <Text style={styles.stockUnit}>tablets</Text>
            </View>
          </View>
          {quantity !== '' && refillAt !== '' && (
            <View style={styles.smartHint}>
              <Text style={styles.smartHintText}>💡 At {timesPerDay}×/day: {Math.floor(parseInt(quantity) / timesPerDay)} day supply · alert at {refillAt} tablets</Text>
            </View>
          )}
        </View>

        {/* Dates */}
        <View style={styles.section}>
          <SectionHeader emoji="📅" bg="#F5F3FF" title="Course Dates" hint="Optional — for fixed-course medications" />
          <View style={styles.datesRow}>
            <TouchableOpacity style={styles.dateBtn} onPress={() => setShowStart(true)} activeOpacity={0.75}>
              <Text style={styles.dateBtnLabel}>Start date</Text>
              <Text style={styles.dateBtnValue}>{startDate ? formatDate(startDate) : 'Not set'}</Text>
            </TouchableOpacity>
            <View style={styles.dateDivider} />
            <TouchableOpacity style={styles.dateBtn} onPress={() => setShowEnd(true)} activeOpacity={0.75}>
              <Text style={styles.dateBtnLabel}>End date</Text>
              <Text style={styles.dateBtnValue}>{endDate ? formatDate(endDate) : 'Not set'}</Text>
            </TouchableOpacity>
          </View>
          {showStart && <DateTimePicker value={startDate ?? new Date()} mode="date" onChange={(_, d) => { setShowStart(Platform.OS === 'ios'); if (d) setStartDate(d); }} />}
          {showEnd   && <DateTimePicker value={endDate ?? new Date()} mode="date" minimumDate={startDate ?? undefined} onChange={(_, d) => { setShowEnd(Platform.OS === 'ios'); if (d) setEndDate(d); }} />}
        </View>

        {/* Doctor */}
        <View style={styles.section}>
          <SectionHeader emoji="🩺" bg="#FDF2F8" title="Doctor Name" hint="Who prescribed this? (optional)" />
          <TextInput style={styles.input} placeholder="e.g. Dr. Sharma" value={doctorName} onChangeText={setDoctorName} autoCapitalize="words" placeholderTextColor="#9CA3AF" />
        </View>

        {/* Notes */}
        <View style={styles.section}>
          <SectionHeader emoji="📝" bg="#F0FDF4" title="Notes / Instructions" hint="Any special instructions (optional)" />
          <TextInput style={[styles.input, styles.notesInput]} placeholder="e.g. Take with warm water, avoid dairy..." value={notes} onChangeText={setNotes} multiline numberOfLines={3} placeholderTextColor="#9CA3AF" textAlignVertical="top" />
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85}>
          <Text style={styles.saveBtnText}>{editing ? 'Save Changes  →' : 'Save Medication  →'}</Text>
        </TouchableOpacity>
        <Text style={styles.saveNote}>
          {editing ? 'Changes are saved on this phone' : 'You can set a reminder right after saving'}
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: '#F8FAFC' },
  scroll:          { padding: 20, paddingBottom: 60 },
  pageHeader:      { marginBottom: 22 },
  pageTitle:       { fontSize: 30, fontWeight: '800', color: '#0F172A', letterSpacing: -0.5 },
  pageSub:         { fontSize: 13, color: '#64748B', marginTop: 4, lineHeight: 20 },
  section:         { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: '#F1F5F9', shadowColor: '#0F172A', shadowOpacity: 0.05, shadowOffset: { width: 0, height: 3 }, shadowRadius: 10, elevation: 2 },
  sectionHeader:   { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  sectionIconBox:  { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  sectionEmoji:    { fontSize: 18 },
  sectionTitle:    { fontSize: 14, fontWeight: '700', color: '#111827' },
  sectionHint:     { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
  req:             { color: '#EF4444' },
  typeRow:         { flexDirection: 'row' },
  typeBtn:         { alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' },
  typeEmoji:       { fontSize: 22, marginBottom: 4 },
  typeLabel:       { fontSize: 12, fontWeight: '600', color: '#64748B' },
  input:           { backgroundColor: '#F8FAFC', borderRadius: 13, borderWidth: 1.5, borderColor: '#E2E8F0', paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, color: '#111827' },
  inputErr:        { borderColor: '#EF4444', backgroundColor: '#FFF5F5' },
  errText:         { fontSize: 12, color: '#EF4444', marginTop: 6, marginLeft: 4 },
  notesInput:      { minHeight: 80, paddingTop: 13 },
  timesRow:        { flexDirection: 'row' },
  timeBtn:         { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 13, borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' },
  timeBtnActive:   { backgroundColor: '#F0FDF4', borderColor: '#059669' },
  timeBtnMain:     { fontSize: 16, fontWeight: '800', color: '#64748B' },
  timeBtnMainActive: { color: '#047857' },
  timeBtnSub:      { fontSize: 10, color: '#9CA3AF', marginTop: 3 },
  timeBtnSubActive:{ color: '#6EE7B7' },
  slotBtn:         { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC', padding: 13 },
  slotEmoji:       { fontSize: 20, marginRight: 12 },
  slotLabel:       { fontSize: 14, fontWeight: '700', color: '#374151' },
  slotTime:        { fontSize: 11, color: '#9CA3AF', marginTop: 1 },
  slotCheck:       { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  slotCheckText:   { fontSize: 12, color: '#FFFFFF', fontWeight: '800' },
  slotHint:        { fontSize: 11, color: '#9CA3AF', marginTop: 10, marginLeft: 2, lineHeight: 16 },
  foodGrid:        { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  foodBtn:         { width: '48.5%', borderRadius: 14, borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC', padding: 13, position: 'relative', marginBottom: 10 },
  foodEmoji:       { fontSize: 22, marginBottom: 6 },
  foodLabel:       { fontSize: 13, fontWeight: '700', color: '#374151' },
  foodHint:        { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
  foodCheck:       { position: 'absolute', top: 10, right: 10, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  foodCheckText:   { fontSize: 11, color: '#FFFFFF', fontWeight: '800' },
  stockRow:        { flexDirection: 'row', alignItems: 'center' },
  stockField:      { flex: 1, alignItems: 'center' },
  stockLabel:      { fontSize: 12, fontWeight: '600', color: '#64748B', alignSelf: 'flex-start', marginLeft: 2, marginBottom: 6 },
  stockInput:      { width: '100%', backgroundColor: '#F8FAFC', borderRadius: 13, borderWidth: 1.5, borderColor: '#E2E8F0', paddingHorizontal: 14, paddingVertical: 13, fontSize: 20, fontWeight: '800', color: '#111827', textAlign: 'center' },
  stockUnit:       { fontSize: 11, color: '#9CA3AF', marginTop: 6 },
  stockDivider:    { width: 1, height: 60, backgroundColor: '#F1F5F9', marginHorizontal: 12 },
  smartHint:       { backgroundColor: '#F0FDF4', borderRadius: 10, padding: 10, marginTop: 12 },
  smartHintText:   { fontSize: 12, color: '#047857', fontWeight: '500' },
  datesRow:        { flexDirection: 'row', alignItems: 'center' },
  dateBtn:         { flex: 1, backgroundColor: '#F8FAFC', borderRadius: 13, borderWidth: 1.5, borderColor: '#E2E8F0', padding: 14 },
  dateBtnLabel:    { fontSize: 11, color: '#9CA3AF', fontWeight: '600', marginBottom: 4 },
  dateBtnValue:    { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  dateDivider:     { width: 1, height: 50, backgroundColor: '#F1F5F9', marginHorizontal: 10 },
  saveBtn:         { backgroundColor: '#0F172A', borderRadius: 18, paddingVertical: 18, alignItems: 'center', marginTop: 8, shadowColor: '#0F172A', shadowOpacity: 0.3, shadowOffset: { width: 0, height: 8 }, shadowRadius: 16, elevation: 6 },
  saveBtnText:     { fontSize: 17, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.2 },
  saveNote:        { textAlign: 'center', fontSize: 12, color: '#9CA3AF', marginTop: 12 },
});