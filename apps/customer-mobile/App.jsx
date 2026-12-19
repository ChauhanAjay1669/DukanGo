import React, { useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { createApiClient } from '@dukaango/api-client';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:5000';

export default function App() {
  const [token, setToken] = useState(null);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [query, setQuery] = useState('Amul Taaza');
  const [results, setResults] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');

  const api = createApiClient({ baseUrl: API_URL, getToken: () => token });

  async function handleLogin() {
    try {
      const data = await api.post('/auth/login', { identifier: phone, password });
      setToken(data.accessToken);
      setStatusMsg(`Welcome, ${data.user.name}`);
    } catch (err) {
      setStatusMsg(err.message);
    }
  }

  async function handleCompare() {
    try {
      const data = await api.get(`/comparison/search?q=${encodeURIComponent(query)}&lat=22.7196&lng=75.8577`);
      setResults(data.results || []);
    } catch (err) {
      setStatusMsg(err.message);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>DukaanGo</Text>
        <Text style={styles.subtitle}>Har Dukaan, Ab Online!</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {statusMsg ? <Text style={styles.notice}>{statusMsg}</Text> : null}

        {!token ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Customer Login</Text>
            <TextInput style={styles.input} placeholder="10-digit Mobile" value={phone} onChangeText={setPhone} />
            <TextInput style={styles.input} placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin}>
              <Text style={styles.btnText}>Login</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Compare Nearby Prices</Text>
          <TextInput style={styles.input} placeholder="Search product..." value={query} onChangeText={setQuery} />
          <TouchableOpacity style={styles.accentBtn} onPress={handleCompare}>
            <Text style={styles.btnText}>Compare Shops</Text>
          </TouchableOpacity>
        </View>

        {results.map((item) => (
          <View key={item.product._id} style={styles.card}>
            <Text style={styles.cardTitle}>{item.product.name} ({item.product.packageSize} {item.product.unit})</Text>
            {item.offers.map((o) => (
              <View key={o.listingId} style={styles.offerRow}>
                <Text style={styles.offerShop}>{o.shopName} ({o.distanceKm} km)</Text>
                <Text style={styles.offerPrice}>₹{(o.finalPayablePaise / 100).toFixed(0)}</Text>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F8FA' },
  header: { backgroundColor: '#14213D', padding: 16 },
  title: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },
  subtitle: { color: '#CBD5E1', fontSize: 12 },
  body: { padding: 16, gap: 12 },
  notice: { color: '#16865C', fontWeight: '600', marginBottom: 4 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#14213D' },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, fontSize: 14 },
  primaryBtn: { backgroundColor: '#14213D', padding: 12, borderRadius: 8, alignItems: 'center' },
  accentBtn: { backgroundColor: '#FF8A00', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700' },
  offerRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  offerShop: { color: '#182230', fontSize: 14 },
  offerPrice: { color: '#16865C', fontWeight: '700', fontSize: 14 },
});
