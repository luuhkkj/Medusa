import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { styles } from '../style';
import {
  Dispositivo,
  limparSessao,
  obterToken,
  requisicaoApi,
} from '../lib/auth';

export default function ConectarDispositivoScreen() {
  const router = useRouter();
  const [dispositivo, setDispositivo] = useState<Dispositivo | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const carregarStatus = useCallback(async () => {
    const token = obterToken();
    if (!token) {
      limparSessao();
      router.replace('/');
      return;
    }

    try {
      setCarregando(true);
      setErro(null);
      const resposta = await requisicaoApi('/v1/dispositivos/status', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const dados = await resposta.json();

      if (!resposta.ok) {
        if (resposta.status === 401) {
          limparSessao();
          router.replace('/');
          return;
        }
        throw new Error(dados?.erro || 'Não foi possível consultar o dispositivo.');
      }

      setDispositivo(dados?.dispositivo || null);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível consultar o dispositivo.',
      );
    } finally {
      setCarregando(false);
    }
  }, [router]);

  useEffect(() => {
    void carregarStatus();
  }, [carregarStatus]);

  return (
    <View style={styles.homeContainer}>
      <View style={styles.deviceHeader}>
        <View style={styles.deviceHeaderTop}>
          <TouchableOpacity
            style={styles.rotasIconButton}
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/telaInicial');
            }}
          >
            <Feather name="arrow-left" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.deviceHeaderTitle}>Dispositivo Medusa</Text>
          <View style={{ width: 38 }} />
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
      >
        {carregando ? (
          <View style={[styles.deviceEmptyCard, { paddingVertical: 50 }]}>
            <ActivityIndicator size="large" color="#B00D58" />
            <Text style={[styles.linkText, { marginTop: 15 }]}>
              Consultando status do dispositivo...
            </Text>
          </View>
        ) : erro ? (
          <View style={styles.deviceEmptyCard}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={64}
              color="#B00D58"
            />
            <Text style={styles.rotasEmptySubtitle}>{erro}</Text>
            <TouchableOpacity
              style={styles.devicePairButton}
              onPress={() => void carregarStatus()}
            >
              <Text style={styles.devicePairButtonText}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        ) : dispositivo?.conectado ? (
          <View style={styles.deviceHeroCard}>
            <View style={styles.deviceHeroHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <MaterialCommunityIcons name="shield-key" size={32} color="#B00D58" />
                <View>
                  <Text style={styles.deviceHeroTitle}>{dispositivo.nome}</Text>
                  {dispositivo.codigoIdentificador ? (
                    <Text style={styles.deviceHeroCode}>
                      {dispositivo.codigoIdentificador}
                    </Text>
                  ) : null}
                </View>
              </View>
              <View style={styles.deviceBadgeConnected}>
                <View style={styles.deviceBadgeConnectedDot} />
                <Text style={styles.deviceBadgeConnectedText}>Conectado</Text>
              </View>
            </View>

            {typeof dispositivo.nivelBateria === 'number' ? (
              <View style={styles.deviceBatteryRow}>
                <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: 'bold' }}>
                  Nível da bateria
                </Text>
                <Text style={{ color: '#2A9D8F', fontSize: 16, fontWeight: 'bold' }}>
                  {dispositivo.nivelBateria}%
                </Text>
              </View>
            ) : null}
            {dispositivo.versaoFirmware ? (
              <Text style={styles.deviceMetaVal}>
                Firmware: {dispositivo.versaoFirmware}
              </Text>
            ) : null}
            {dispositivo.ultimoPing ? (
              <Text style={styles.deviceMetaVal}>
                Último sinal: {new Date(dispositivo.ultimoPing).toLocaleString('pt-BR')}
              </Text>
            ) : null}
          </View>
        ) : (
          <View style={styles.deviceEmptyCard}>
            <MaterialCommunityIcons name="key-wireless" size={72} color="#777777" />
            <Text style={styles.rotasEmptyTitle}>Nenhum dispositivo conectado</Text>
            <Text style={styles.rotasEmptySubtitle}>
              A integração Bluetooth e o protocolo do dispositivo ainda precisam
              ser definidos. O aplicativo não simula pareamentos nem registra
              alertas de pânico sem comunicação real com o hardware.
            </Text>
            <TouchableOpacity
              style={styles.devicePairButton}
              onPress={() => void carregarStatus()}
            >
              <Feather name="refresh-cw" size={18} color="#FFFFFF" />
              <Text style={styles.devicePairButtonText}>Atualizar status</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomNavBar}>
        <TouchableOpacity
          style={styles.bottomNavItem}
          onPress={() => router.replace('/telaInicial')}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons name="home" size={24} color="#888888" />
          <Text style={styles.bottomNavLabel}>Início</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.bottomNavItem}
          onPress={() => router.push('/rotas')}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons name="map-marker-path" size={24} color="#888888" />
          <Text style={styles.bottomNavLabel}>Rotas</Text>
        </TouchableOpacity>
        <View style={styles.bottomNavItem}>
          <MaterialCommunityIcons name="bluetooth-connect" size={24} color="#B00D58" />
          <Text style={[styles.bottomNavLabel, styles.bottomNavLabelActive]}>
            Dispositivo
          </Text>
        </View>
        <TouchableOpacity
          style={styles.bottomNavItem}
          onPress={() => router.push('/perfil')}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons name="account" size={24} color="#888888" />
          <Text style={styles.bottomNavLabel}>Perfil</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
