import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SecureStore from 'expo-secure-store';
import { createApiClient } from '@dukaango/api-client';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://dukango.onrender.com';
const AUTH_KEY = 'dukaango_delivery_auth';

export default function App() {
  const [auth, setAuthState] = useState({ user: null, accessToken: null, refreshToken: null });
  const authRef = useRef(auth);
  authRef.current = auth;

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [deliveries, setDeliveries] = useState([]);
  const [otpMap, setOtpMap] = useState({});
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  async function saveAuth(next) {
    setAuthState(next);
    authRef.current = next;
    await SecureStore.setItemAsync(AUTH_KEY, JSON.stringify(next));
  }

  async function clearAuth() {
    const empty = { user: null, accessToken: null, refreshToken: null };
    setAuthState(empty);
    authRef.current = empty;
    await SecureStore.deleteItemAsync(AUTH_KEY);
  }

  const api = useRef(
    createApiClient({
      baseUrl: API_URL,
      getToken: () => authRef.current?.accessToken,
      getRefreshToken: () => authRef.current?.refreshToken,
      onTokensRefreshed: (data) => saveAuth(data),
      onAuthFailure: () => clearAuth(),
    })
  ).current;

  useEffect(() => {
    (async () => {
      try {
        const stored = await SecureStore.getItemAsync(AUTH_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          setAuthState(parsed);
          authRef.current = parsed;
          await loadDeliveries();
        }
      } catch {
        // Ignore storage read errors
      }
    })();
  }, []);

  async function loadDeliveries() {
    setErrorMsg('');
    try {
      const [avail, mine] = await Promise.all([
        api.get('/deliveries/available'),
        api.get('/deliveries/my-assignments'),
      ]);
      setDeliveries([...(mine.deliveries || []), ...(avail.deliveries || [])]);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleLogin() {
    setErrorMsg('');
    try {
      const data = await api.post('/auth/login', { identifier: phone, password });
      await saveAuth(data);
      setStatusMsg(`Logged in as ${data.user.name}`);
      await loadDeliveries();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleAccept(deliveryId) {
    setErrorMsg('');
    try {
      await api.post('/deliveries/assign', { deliveryId });
      setStatusMsg('Delivery assigned!');
      await loadDeliveries();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleStatus(deliveryId, status) {
    setErrorMsg('');
    try {
      await api.patch(`/deliveries/${deliveryId}/status`, { status });
      setStatusMsg(`Marked ${status}`);
      await loadDeliveries();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleVerifyOtp(deliveryId) {
    setErrorMsg('');
    try {
      await api.post(`/deliveries/${deliveryId}/verify-otp`, { otp: otpMap[deliveryId] || '' });
      setStatusMsg('Order Delivered!');
      await loadDeliveries();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.title}>DukaanGo Delivery Partner</Text>
        {auth.user && (
          <TouchableOpacity onPress={clearAuth}>
            <Text style={styles.logout}>Logout</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
        {statusMsg ? <Text style={styles.notice}>{statusMsg}</Text> : null}

        {!auth.user ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Partner Login</Text>
            <TextInput style={styles.input} placeholder="10-digit Mobile" value={phone} onChangeText={setPhone} />
            <TextInput style={styles.input} placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin}>
              <Text style={styles.btnText}>Sign In</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.accentBtn} onPress={loadDeliveries}>
            <Text style={styles.btnText}>Refresh Deliveries</Text>
          </TouchableOpacity>
        )}

        {deliveries.map((d) => (
          <View key={d._id} style={styles.card}>
            <Text style={styles.cardTitle}>
              Order {d.orderId?.orderNumber} · {d.status}
            </Text>
            <Text style={styles.muted}>Pickup: {d.shopId?.name}</Text>
            {d.status === 'AVAILABLE' ? (
              <TouchableOpacity style={styles.primaryBtn} onPress={() => handleAccept(d._id)}>
                <Text style={styles.btnText}>Accept Delivery</Text>
              </TouchableOpacity>
            ) : d.status !== 'DELIVERED' ? (
              <View style={{ gap: 8 }}>
                {d.status === 'ASSIGNED' && (
                  <TouchableOpacity style={styles.primaryBtn} onPress={() => handleStatus(d._id, 'PICKED_UP')}>
                    <Text style={styles.btnText}>Mark Picked Up</Text>
                  </TouchableOpacity>
                )}
                {d.status === 'PICKED_UP' && (
                  <TouchableOpacity style={styles.primaryBtn} onPress={() => handleStatus(d._id, 'OUT_FOR_DELIVERY')}>
                    <Text style={styles.btnText}>Mark Out For Delivery</Text>
                  </TouchableOpacity>
                )}
                <TextInput
                  style={styles.input}
                  placeholder="Enter 6-digit Customer OTP"
                  value={otpMap[d._id] || ''}
                  onChangeText={(val) => setOtpMap({ ...otpMap, [d._id]: val })}
                />
                <TouchableOpacity style={styles.accentBtn} onPress={() => handleVerifyOtp(d._id)}>
                  <Text style={styles.btnText}>Verify OTP & Complete</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F8FA' },
  header: { backgroundColor: '#14213D', padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  logout: { color: '#FF8A00', fontWeight: '600', fontSize: 13 },
  body: { padding: 16, gap: 12 },
  notice: { color: '#16865C', fontWeight: '600' },
  errorText: { color: '#D64545', fontWeight: '600' },
  muted: { color: '#697586', fontSize: 12 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#14213D' },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10 },
  primaryBtn: { backgroundColor: '#14213D', padding: 12, borderRadius: 8, alignItems: 'center' },
  accentBtn: { backgroundColor: '#FF8A00', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700' },
});
