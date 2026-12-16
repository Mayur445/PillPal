import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAccessToken, login, register, logout } from '../api/client';
import { pushAll } from '../api/sync';

function friendlyError(e: any): string {
  const raw = String(e?.message ?? e);
  try {
    const data = JSON.parse(raw);
    if (data.detail) return String(data.detail);
    return Object.values(data).flat().join(' ');
  } catch {
    return 'Could not connect. Check your internet and try again.';
  }
}

export default function AccountScreen() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    getAccessToken().then(t => setLoggedIn(!!t));
  }, []);

  async function submit() {
    setError('');
    if (!username.trim() || !password) {
      setError('Enter username and password.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'register') await register(username.trim(), email.trim(), password);
      else await login(username.trim(), password);
      setPassword('');
      setLoggedIn(true);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  async function backUp() {
    setMsg('');
    setSyncing(true);
    try {
      const n = await pushAll();
      setMsg(`Backed up ${n} medication${n === 1 ? '' : 's'} ✅`);
    } catch (e) {
      setMsg('Backup failed. Check your internet and try again.');
    } finally {
      setSyncing(false);
    }
  }

  async function signOut() {
    await logout();
    setMsg('');
    setLoggedIn(false);
  }

  if (loggedIn) {
    return (
      <SafeAreaView style={s.container}>
        <View style={s.card}>
          <Text style={s.title}>Signed in ✅</Text>
          <Text style={s.sub}>Back up your medicines and history to the cloud.</Text>
          <TouchableOpacity style={s.btn} onPress={backUp} disabled={syncing}>
            {syncing ? <ActivityIndicator color="#FFF" /> : (
              <Text style={s.btnText}>Back up now</Text>
            )}
          </TouchableOpacity>
          {!!msg && <Text style={s.hint}>{msg}</Text>}
          <TouchableOpacity style={[s.btn, s.btnOutline]} onPress={signOut}>
            <Text style={s.btnOutlineText}>Sign out</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
          <View style={s.card}>
            <Text style={s.title}>{mode === 'login' ? 'Sign in' : 'Create account'}</Text>
            <Text style={s.sub}>Optional. The app works without an account.</Text>

            <TextInput style={s.input} placeholder="Username" autoCapitalize="none"
              value={username} onChangeText={setUsername} />
            {mode === 'register' && (
              <TextInput style={s.input} placeholder="Email (optional)" autoCapitalize="none"
                keyboardType="email-address" value={email} onChangeText={setEmail} />
            )}
            <TextInput style={s.input} placeholder="Password" secureTextEntry
              value={password} onChangeText={setPassword} />

            {!!error && <Text style={s.error}>{error}</Text>}

            <TouchableOpacity style={s.btn} onPress={submit} disabled={busy}>
              {busy ? <ActivityIndicator color="#FFF" /> : (
                <Text style={s.btnText}>{mode === 'login' ? 'Sign in' : 'Create account'}</Text>
              )}
            </TouchableOpacity>
            {busy && <Text style={s.hint}>First time can take up to a minute. Please wait.</Text>}

            <TouchableOpacity onPress={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
              <Text style={s.link}>
                {mode === 'login' ? 'New here? Create an account' : 'Have an account? Sign in'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  card: { backgroundColor: '#FFF', borderRadius: 20, padding: 20, margin: 16,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10, elevation: 3 },
  title: { fontSize: 24, fontWeight: '800', color: '#0F172A' },
  sub: { fontSize: 14, color: '#64748B', marginTop: 4, marginBottom: 16 },
  input: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 14,
    fontSize: 16, marginBottom: 12, backgroundColor: '#F8FAFC' },
  error: { color: '#EF4444', marginBottom: 12, fontSize: 14 },
  btn: { backgroundColor: '#2563EB', borderRadius: 12, padding: 16, alignItems: 'center' },
  btnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  btnOutline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#2563EB', marginTop: 8 },
  btnOutlineText: { color: '#2563EB', fontSize: 16, fontWeight: '700' },
  hint: { color: '#64748B', fontSize: 13, marginTop: 10, marginBottom: 6, textAlign: 'center' },
  link: { color: '#2563EB', fontSize: 15, fontWeight: '600', marginTop: 16, textAlign: 'center' },
});