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
  { key: 'CUSTOMER', label: 'Customer' },
  { key: 'VENDOR', label: 'Shopkeeper' },
  { key: 'DELIVERY_PARTNER', label: 'Delivery' },
];

const DRIPS = [
  { w: 54, h: 32 },
  { w: 46, h: 52 },
  { w: 52, h: 28 },
  { w: 62, h: 46 },
  { w: 48, h: 60 },
  { w: 52, h: 34 },
  { w: 58, h: 48 },
];

export default function AuthScreen({ api, onAuthSuccess, onContinueGuest }) {
  const [mode, setMode] = useState('login'); // login | register
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('CUSTOMER');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit() {
    setError('');
    const digits = phone.replace(/\D/g, '');

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Please enter your full name (min 2 characters).');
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
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (!phone.trim() || !password) {
      setError('Enter your mobile number and password.');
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
        {/* Top Solid Brand Header + Wavy Drip Edge */}
        <View style={styles.headerBlock}>
          <Text style={styles.headerTitle}>
            {mode === 'login' ? 'Sign In' : 'Sign Up'}
          </Text>
        </View>

        <View style={styles.dripRow} pointerEvents="none">
          {DRIPS.map((d, i) => (
            <View
              key={i}
              style={[
                styles.drip,
                {
                  width: `${100 / DRIPS.length + 2}%`,
                  height: d.h,
                  borderBottomLeftRadius: 34,
                  borderBottomRightRadius: 34,
                },
              ]}
            />
          ))}
        </View>

        {/* Clean Form Area */}
        <View style={styles.formWrap}>
          <Text style={styles.welcome}>
            {mode === 'login' ? 'Welcome Back!' : 'Hey, Welcome!'}
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {mode === 'register' && (
            <>
              <View style={styles.roleRow}>
                {ROLES.map((r) => {
                  const active = role === r.key;
                  return (
                    <TouchableOpacity
                      key={r.key}
                      style={[styles.rolePill, active && styles.rolePillActive]}
                      onPress={() => setRole(r.key)}
                    >
                      <Text style={[styles.roleText, active && styles.roleTextActive]}>
                        {r.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.underlineField}>
                <Text style={styles.fieldIcon}>👤</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Full Name"
                  placeholderTextColor="#94A3B8"
                  value={name}
                  onChangeText={setName}
                />
              </View>
            </>
          )}

          <View style={styles.underlineField}>
            <Text style={styles.fieldIcon}>📱</Text>
            <TextInput
              style={styles.input}
              placeholder="10-digit Mobile Number"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              maxLength={13}
              value={phone}
              onChangeText={setPhone}
            />
          </View>

          <View style={styles.underlineField}>
            <Text style={styles.fieldIcon}>🔒</Text>
            <TextInput
              style={styles.input}
              placeholder={mode === 'register' ? 'Enter 8+ char Password' : 'Password'}
              placeholderTextColor="#94A3B8"
              secureTextEntry={!showPass}
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity onPress={() => setShowPass(!showPass)}>
              <Text style={styles.eye}>{showPass ? 'Hide' : 'Show'}</Text>
            </TouchableOpacity>
          </View>

          {mode === 'register' && (
            <View style={styles.underlineField}>
              <Text style={styles.fieldIcon}>🔒</Text>
              <TextInput
                style={styles.input}
                placeholder="Confirm Password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showPass}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />
            </View>
          )}

          {mode === 'login' && (
            <View style={styles.optionsRow}>
              <TouchableOpacity
                style={styles.rememberRow}
                onPress={() => setRememberMe(!rememberMe)}
              >
                <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                  {rememberMe ? <Text style={styles.checkMark}>✓</Text> : null}
                </View>
                <Text style={styles.optionText}>Remember me</Text>
              </TouchableOpacity>
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.submitBtn, loading && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitText}>
                {mode === 'login' ? 'Log In' : 'Sign Up'}
              </Text>
            )}
          </TouchableOpacity>

          <View style={styles.switchRow}>
            <Text style={styles.switchMuted}>
              {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
            >
              <Text style={styles.switchLink}>
                {mode === 'login' ? 'Sign Up' : 'Sign In'}
              </Text>
            </TouchableOpacity>
          </View>

          {onContinueGuest && (
            <TouchableOpacity style={styles.guestWrap} onPress={onContinueGuest}>
              <Text style={styles.guestText}>Explore nearby shops as Guest →</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const BRAND = '#0B6E4F';
const TOP_PAD = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 32 : 52;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4F7F6' },
  scroll: { flexGrow: 1, backgroundColor: '#F4F7F6' },
  headerBlock: {
    backgroundColor: BRAND,
    paddingTop: TOP_PAD,
    paddingBottom: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  dripRow: {
    flexDirection: 'row',
    marginTop: -2,
    overflow: 'hidden',
    backgroundColor: '#F4F7F6',
  },
  drip: {
    backgroundColor: BRAND,
    marginHorizontal: -2,
    elevation: 6,
  },
  formWrap: {
    flex: 1,
    paddingHorizontal: 30,
    paddingTop: 22,
    paddingBottom: 36,
  },
  welcome: {
    fontSize: 23,
    fontWeight: '800',
    color: BRAND,
    textAlign: 'center',
    marginBottom: 24,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  errorText: { color: '#DC2626', fontSize: 12, fontWeight: '600', textAlign: 'center' },
  roleRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  rolePill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  rolePillActive: { backgroundColor: '#E6F4EE', borderColor: BRAND },
  roleText: { fontSize: 11.5, fontWeight: '700', color: '#475569' },
  roleTextActive: { color: BRAND },
  underlineField: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1.2,
    borderBottomColor: '#CBD5E1',
    paddingVertical: 8,
    marginBottom: 18,
  },
  fieldIcon: { fontSize: 15, marginRight: 10, opacity: 0.75 },
  input: {
    flex: 1,
    fontSize: 14.5,
    color: '#0F172A',
    paddingVertical: 4,
  },
  eye: { fontSize: 12, fontWeight: '700', color: BRAND, paddingLeft: 8 },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -4,
    marginBottom: 26,
  },
  rememberRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  checkbox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.4,
    borderColor: '#64748B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: { backgroundColor: BRAND, borderColor: BRAND },
  checkMark: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  optionText: { fontSize: 12, color: '#475569', fontWeight: '600' },
  forgotText: { fontSize: 12, color: BRAND, fontWeight: '700' },
  submitBtn: {
    backgroundColor: BRAND,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
    elevation: 3,
  },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', letterSpacing: 0.3 },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  switchMuted: { fontSize: 12.5, color: '#475569' },
  switchLink: { fontSize: 12.5, color: BRAND, fontWeight: '800', textDecorationLine: 'underline' },
  guestWrap: { alignItems: 'center', marginTop: 22 },
  guestText: { fontSize: 12.5, color: '#64748B', fontWeight: '700' },
});
