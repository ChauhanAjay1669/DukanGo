import React, { useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { createApiClient } from '@dukaango/api-client';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:5000';

export default function App() {
  const [token, setToken] = useState(null);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [deliveries, setDeliveries] = useState([]);
  const [otpMap, setOtpMap] = useState({});
  const [statusMsg, setStatusMsg] = useState('');

  const api = createApiClient({ baseUrl: API_URL, getToken: () => token });

  async function loadDeliveries() {
    try {
      const [avail, mine] = await Promise.all([
        api.get('/deliveries/available'),
        api.get('/deliveries/my-assignments'),
      ]);
      setDeliveries([...(mine.deliveries || []), ...(avail.deliveries || [])]);
    } catch (err) {
      setStatusMsg(err.message);
    }
  }

  async function handleLogin() {
    try {
      const data = await api.post('/auth/login', { identifier: phone, password });
      setToken(data.accessToken);
      setStatusMsg(`Logged in as ${data.user.name}`);
      await loadDeliveries();
    } catch (err) {
      setStatusMsg(err.message);
    }
  }

  async function handleAccept(deliveryId) {
    try {
      await api.post('/deliveries/assign', { deliveryId });
      setStatusMsg('Delivery assigned!');
      await loadDeliveries();
    } catch (err) {
      setStatusMsg(err.message);
    }
  }

  async function handleVerifyOtp(deliveryId) {
    try {
      await api.post(`/deliveries/${deliveryId}/verify-otp`, { otp: otpMap[deliveryId] || '' });
      setStatusMsg('Order Delivered!');
      await loadDeliveries();
    } catch (err) {
      setStatusMsg(err.message);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>DukaanGo Delivery Partner</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {statusMsg ? <Text style={styles.notice}>{statusMsg}</Text> : null}

        {!token ? (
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
            <Text style={styles.cardTitle}>Order {d.orderId?.orderNumber} · {d.status}</Text>
            <Text>Pickup: {d.shopId?.name}</Text>
            {d.status === 'AVAILABLE' ? (
              <TouchableOpacity style={styles.primaryBtn} onPress={() => handleAccept(d._id)}>
                <Text style={styles.btnText}>Accept Delivery</Text>
              </TouchableOpacity>
            ) : d.status !== 'DELIVERED' ? (
              <View style={{ gap: 8 }}>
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
  header: { backgroundColor: '#14213D', padding: 16 },
  title: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  body: { padding: 16, gap: 12 },
  notice: { color: '#16865C', fontWeight: '600' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#14213D' },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10 },
  primaryBtn: { backgroundColor: '#14213D', padding: 12, borderRadius: 8, alignItems: 'center' },
  accentBtn: { backgroundColor: '#FF8A00', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700' },
});
