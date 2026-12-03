import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import axios from "axios";
import { styles } from "../style";
import { ConsentCheckbox } from "../components/verification/ConsentCheckbox";
import { api } from "../services/api";

export default function IdentidadeScreen() {
  const router = useRouter();
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (loading) return;

    if (!consent) {
      Alert.alert(
        "Autorização necessária",
        "Autorize a análise dos dados informados no cadastro.",
      );
      return;
    }

    try {
      setLoading(true);
      const { data } = await api.post<{ solicitacaoId: number }>(
        "/v1/verificacoes",
      );

      router.replace({
        pathname: "/verificacaoEnviada",
        params: { verificationId: String(data.solicitacaoId) },
      });
    } catch (error) {
      const message = axios.isAxiosError<{ erro?: string }>(error)
        ? error.response?.data?.erro
        : undefined;

      Alert.alert(
        "Não foi possível enviar",
        message ?? "Confira a conexão e tente novamente.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView
      style={styles.containerVerificacao}
      contentContainerStyle={localStyles.scrollContent}
    >
      <View style={styles.headerVerificacao}>
        <Text style={styles.headerTitleVerificacao}>Análise do cadastro</Text>
      </View>

      <View style={styles.contentVerificacao}>
        <View style={styles.iconContainerVerificacao}>
          <MaterialCommunityIcons
            name="account-check-outline"
            size={76}
            color="#B00D58"
          />
        </View>

        <Text style={styles.descriptionVerificacao}>
          Envie seu cadastro para análise. Um administrador revisará as
          informações básicas da conta antes de liberar o acesso.
        </Text>

        <ConsentCheckbox checked={consent} onChange={setConsent} />

        <TouchableOpacity
          style={styles.buttonVerificacao}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Enviar para análise</Text>
          )}
        </TouchableOpacity>

        <Text style={localStyles.note}>
          A análise cadastral não é uma verificação biométrica nem substitui
          validação de identidade por um serviço especializado.
        </Text>
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  note: {
    marginTop: 16,
    color: "#666",
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
});
