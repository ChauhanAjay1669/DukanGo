import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const TILE_ROWS = [
  [
    { emoji: '🥛', label: 'Milk', bg: '#E6FFFA' },
    { emoji: '🍌', label: 'Fruits', bg: '#FFF7ED' },
    { emoji: '🌾', label: 'Atta', bg: '#F0FDF4' },
    { emoji: '🍞', label: 'Bread', bg: '#EFF6FF' },
  ],
  [
    { emoji: '🫙', label: 'Oil & Ghee', bg: '#FEF3C7' },
    { emoji: '🥦', label: 'Veggies', bg: '#ECFDF5' },
    { emoji: '🍪', label: 'Snacks', bg: '#FFF1F2' },
    { emoji: '🧀', label: 'Dairy', bg: '#F0F9FF' },
  ],
];

const ROLES = [
  { key: 'CUSTOMER', title: 'Customer', icon: '🛍️' },
  { key: 'VENDOR', title: 'Shopkeeper', icon: '🏪' },
  { key: 'DELIVERY_PARTNER', title: 'Delivery', icon: '🛵' },
];

export default function AuthScreen({ api, onAuthSuccess, onContinueGuest }) {
  const [mode, setMode] = useState('login'); // login | register
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('CUSTOMER');
  const [showPass, setShowPass] = useState(false);
  const [focused, setFocused] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit() {
    setError('');
    const digits = phone.replace(/\D/g, '');
    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (!/^[6-9]\d{9}$/.test(digits.slice(-10))) {
        setError('Enter a valid 10-digit Indian mobile number starting with 6–9.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
    } else if (!phone.trim() || !password) {
      setError('Enter both your mobile number and password.');
      return;
    }

    setLoading(true);
    try {
      const data =
        mode === 'login'
          ? await api.post('/auth/login', {
              identifier: phone.trim(),
              password,
            })
          : await api.post('/auth/register', {
              name: name.trim(),
              phone: digits.slice(-10),
              password,
              role,
            });
      await onAuthSuccess(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Top Floating Grocery Tile Grid (clean Blinkit-style layout in white/mint) */}
        <View style={styles.tilesWrap}>
          {TILE_ROWS.map((row, rIdx) => (
            <View key={rIdx} style={styles.tileRow}>
              {row.map((t) => (
                <View key={t.label} style={[styles.tile, { backgroundColor: t.bg }]}>
                  <Text style={styles.tileEmoji}>{t.emoji}</Text>
                  <Text style={styles.tileLabel}>{t.label}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>

        {/* Centered Brand Mark & Headline */}
        <View style={styles.brandCenter}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoText}>DG</Text>
          </View>
          <Text style={styles.headline}>India's local price app</Text>
          <Text style={styles.subline}>Compare nearby shops • Live shelf stock • Bargain</Text>
        </View>

        {/* Elevated White Login / Signup Card */}
        <View style={styles.card}>
          <View style={styles.segmentTrack}>
            <TouchableOpacity
              style={[styles.segmentBtn, mode === 'login' && styles.segmentActive]}
              onPress={() => {
                setMode('login');
                setError('');
              }}
            >
              <Text style={[styles.segmentText, mode === 'login' && styles.segmentTextActive]}>
                Sign In
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segmentBtn, mode === 'register' && styles.segmentActive]}
              onPress={() => {
                setMode('register');
                setError('');
              }}
            >
              <Text style={[styles.segmentText, mode === 'register' && styles.segmentTextActive]}>
                Create Account
              </Text>
            </TouchableOpacity>
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {mode === 'register' && (
            <>
              <View style={styles.roleRow}>
                {ROLES.map((item) => {
                  const active = role === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[styles.roleChip, active && styles.roleChipActive]}
                      onPress={() => setRole(item.key)}
                    >
                      <Text style={styles.roleEmoji}>{item.icon}</Text>
                      <Text style={[styles.roleText, active && styles.roleTextActive]}>
                        {item.title}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TextInput
                style={[styles.input, focused === 'name' && styles.inputFocused]}
                placeholder="Full Name"
                placeholderTextColor="#94A3B8"
                value={name}
                onChangeText={setName}
                onFocus={() => setFocused('name')}
                onBlur={() => setFocused('')}
              />
            </>
          )}

          <View style={[styles.phoneWrap, focused === 'phone' && styles.inputFocused]}>
            <Text style={styles.prefix}>+91</Text>
            <TextInput
              style={styles.phoneInput}
              placeholder="10-digit mobile number"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              maxLength={13}
              value={phone}
              onChangeText={setPhone}
              onFocus={() => setFocused('phone')}
              onBlur={() => setFocused('')}
            />
          </View>

          <View style={[styles.phoneWrap, focused === 'pass' && styles.inputFocused]}>
            <TextInput
              style={styles.phoneInput}
              placeholder={mode === 'register' ? 'Password (min 8 characters)' : 'Enter password'}
              placeholderTextColor="#94A3B8"
              secureTextEntry={!showPass}
              value={password}
              onChangeText={setPassword}
              onFocus={() => setFocused('pass')}
              onBlur={() => setFocused('')}
            />
            <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPass(!showPass)}>
              <Text style={styles.eyeText}>{showPass ? 'Hide' : 'Show'}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, loading && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitText}>
                {mode === 'login' ? 'Continue with Phone' : 'Create Free Account'}
              </Text>
            )}
          </TouchableOpacity>

          {onContinueGuest && (
            <TouchableOpacity style={styles.guestBtn} onPress={onContinueGuest}>
              <Text style={styles.guestText}>or browse nearby shops as Guest</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const TOP_PAD = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 12 : 20;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flexGrow: 1, paddingTop: TOP_PAD, paddingBottom: 28, justifyContent: 'space-between' },
  tilesWrap: { paddingHorizontal: 14, gap: 10 },
  tileRow: { flexDirection: 'row', gap: 10 },
  tile: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  tileEmoji: { fontSize: 28 },
  tileLabel: { fontSize: 10.5, fontWeight: '700', color: '#0F172A' },
  brandCenter: { alignItems: 'center', paddingVertical: 18, paddingHorizontal: 20 },
  logoBadge: {
    width: 66,
    height: 66,
    borderRadius: 20,
    backgroundColor: '#0F766E',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    marginBottom: 12,
  },
  logoText: { color: '#FFFFFF', fontSize: 24, fontWeight: '900', letterSpacing: 0.5 },
  headline: { fontSize: 23, fontWeight: '900', color: '#0F172A', letterSpacing: -0.4 },
  subline: { fontSize: 12.5, color: '#64748B', marginTop: 4, fontWeight: '600' },
  card: {
    marginHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 4,
    gap: 10,
  },
  segmentTrack: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 2,
  },
  segmentBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  segmentActive: { backgroundColor: '#FFFFFF', elevation: 2 },
  segmentText: { fontSize: 13, fontWeight: '700', color: '#64748B' },
  segmentTextActive: { color: '#0F766E' },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 10,
  },
  errorText: { color: '#DC2626', fontSize: 12, fontWeight: '600' },
  roleRow: { flexDirection: 'row', gap: 6 },
  roleChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  roleChipActive: { backgroundColor: '#F0FDFA', borderColor: '#0F766E' },
  roleEmoji: { fontSize: 13 },
  roleText: { fontSize: 11.5, fontWeight: '700', color: '#334155' },
  roleTextActive: { color: '#0F766E' },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0F172A',
  },
  phoneWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  inputFocused: { borderColor: '#0F766E', backgroundColor: '#FFFFFF' },
  prefix: { fontSize: 14, fontWeight: '800', color: '#0F766E', marginRight: 8 },
  phoneInput: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#0F172A' },
  eyeBtn: { paddingLeft: 10, paddingVertical: 8 },
  eyeText: { color: '#F97316', fontSize: 12, fontWeight: '800' },
  submitBtn: {
    backgroundColor: '#0F766E',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
    elevation: 2,
  },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  guestBtn: { alignItems: 'center', paddingVertical: 6 },
  guestText: { color: '#0F766E', fontSize: 13, fontWeight: '700' },
});
