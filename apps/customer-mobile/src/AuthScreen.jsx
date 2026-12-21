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

const ROLES = [
  { key: 'CUSTOMER', title: 'Customer', sub: 'Compare & buy', icon: '🛍️' },
  { key: 'VENDOR', title: 'Shopkeeper', sub: 'Sell online', icon: '🏪' },
  { key: 'DELIVERY_PARTNER', title: 'Delivery', sub: 'Earn per trip', icon: '🛵' },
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
        {/* Branded Hero Top */}
        <View style={styles.hero}>
          <View style={styles.heroTopRow}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoText}>DG</Text>
            </View>
            <View style={styles.taglinePill}>
              <Text style={styles.taglinePillText}>Har Dukaan, Ab Online!</Text>
            </View>
          </View>

          <Text style={styles.heroTitle}>
            {mode === 'login' ? 'Welcome back 👋' : 'Join DukaanGo 🚀'}
          </Text>
          <Text style={styles.heroSub}>
            {mode === 'login'
              ? 'Sign in to compare live local prices, reserve shelf stock, and bargain directly.'
              : 'Create your account in 30 seconds — as a shopper, local shopkeeper, or delivery partner.'}
          </Text>

          <View style={styles.featureRow}>
            <View style={styles.featureChip}>
              <Text style={styles.featureText}>● Live Stock</Text>
            </View>
            <View style={styles.featureChip}>
              <Text style={styles.featureText}>● Best Price</Text>
            </View>
            <View style={styles.featureChip}>
              <Text style={styles.featureText}>● Bargain</Text>
            </View>
          </View>
        </View>

        {/* Curved White Auth Sheet */}
        <View style={styles.sheet}>
          {/* Segmented Mode Switch */}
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
              <Text style={styles.errorText}>⚠️ {error}</Text>
            </View>
          ) : null}

          {mode === 'register' && (
            <>
              <Text style={styles.label}>I am joining as</Text>
              <View style={styles.roleRow}>
                {ROLES.map((item) => {
                  const active = role === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[styles.roleCard, active && styles.roleCardActive]}
                      onPress={() => setRole(item.key)}
                    >
                      <Text style={styles.roleIcon}>{item.icon}</Text>
                      <Text style={[styles.roleTitle, active && styles.roleTitleActive]}>
                        {item.title}
                      </Text>
                      <Text style={styles.roleSub}>{item.sub}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={[styles.input, focused === 'name' && styles.inputFocused]}
                placeholder="e.g. Ajay Chauhan"
                placeholderTextColor="#94A3B8"
                value={name}
                onChangeText={setName}
                onFocus={() => setFocused('name')}
                onBlur={() => setFocused('')}
              />
            </>
          )}

          <Text style={styles.label}>Mobile Number</Text>
          <View style={[styles.phoneWrap, focused === 'phone' && styles.inputFocused]}>
            <View style={styles.countryPill}>
              <Text style={styles.countryText}>🇮🇳 +91</Text>
            </View>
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

          <Text style={styles.label}>Password</Text>
          <View style={[styles.phoneWrap, focused === 'pass' && styles.inputFocused]}>
            <TextInput
              style={styles.phoneInput}
              placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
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
                {mode === 'login' ? 'Sign In to DukaanGo →' : 'Create Free Account →'}
              </Text>
            )}
          </TouchableOpacity>

          {onContinueGuest && (
            <TouchableOpacity style={styles.guestBtn} onPress={onContinueGuest}>
              <Text style={styles.guestText}>Explore nearby shops as Guest</Text>
            </TouchableOpacity>
          )}

          <Text style={styles.footerNote}>
            Secure JWT login • Real-time local shelf inventory
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const TOP_PAD = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 12 : 20;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#14213D' },
  scroll: { flexGrow: 1 },
  hero: {
    paddingTop: TOP_PAD,
    paddingHorizontal: 22,
    paddingBottom: 28,
    backgroundColor: '#14213D',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FF8A00',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
  },
  logoText: { color: '#FFFFFF', fontSize: 19, fontWeight: '900', letterSpacing: 0.5 },
  taglinePill: {
    backgroundColor: 'rgba(255,138,0,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,138,0,0.45)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  taglinePillText: { color: '#FFB35C', fontSize: 11, fontWeight: '700' },
  heroTitle: { color: '#FFFFFF', fontSize: 28, fontWeight: '800', letterSpacing: -0.3 },
  heroSub: { color: '#B8C4DA', fontSize: 13.5, lineHeight: 20, marginTop: 6 },
  featureRow: { flexDirection: 'row', gap: 8, marginTop: 16, flexWrap: 'wrap' },
  featureChip: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  featureText: { color: '#E2E8F0', fontSize: 11, fontWeight: '700' },
  sheet: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 32,
  },
  segmentTrack: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
  },
  segmentBtn: { flex: 1, paddingVertical: 11, borderRadius: 11, alignItems: 'center' },
  segmentActive: { backgroundColor: '#FFFFFF', elevation: 2 },
  segmentText: { fontSize: 13.5, fontWeight: '700', color: '#64748B' },
  segmentTextActive: { color: '#14213D' },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { color: '#DC2626', fontSize: 12.5, fontWeight: '600', lineHeight: 18 },
  label: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
    marginTop: 10,
  },
  roleRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  roleCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  roleCardActive: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FF8A00',
  },
  roleIcon: { fontSize: 20, marginBottom: 4 },
  roleTitle: { fontSize: 12, fontWeight: '800', color: '#1E293B' },
  roleTitleActive: { color: '#C2410C' },
  roleSub: { fontSize: 10, color: '#64748B', marginTop: 1 },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 14.5,
    color: '#0F172A',
  },
  phoneWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    overflow: 'hidden',
  },
  inputFocused: { borderColor: '#FF8A00', backgroundColor: '#FFFFFF' },
  countryPill: {
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
    backgroundColor: '#F1F5F9',
  },
  countryText: { fontSize: 13, fontWeight: '700', color: '#14213D' },
  phoneInput: {
    flex: 1,
    paddingHorizontal: 13,
    paddingVertical: 13,
    fontSize: 14.5,
    color: '#0F172A',
  },
  eyeBtn: { paddingHorizontal: 14, paddingVertical: 12 },
  eyeText: { color: '#FF8A00', fontSize: 12.5, fontWeight: '800' },
  submitBtn: {
    backgroundColor: '#FF8A00',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 22,
    elevation: 4,
  },
  submitText: { color: '#FFFFFF', fontSize: 15.5, fontWeight: '800', letterSpacing: 0.2 },
  guestBtn: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  guestText: { color: '#14213D', fontSize: 13.5, fontWeight: '700' },
  footerNote: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 18,
    fontWeight: '600',
  },
});
