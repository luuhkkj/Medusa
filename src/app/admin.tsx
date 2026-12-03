import React, { useCallback, useEffect, useState } from "react";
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
import axios from "axios";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "../services/api";
import { styles } from "../style";
import { limparSessao } from "../lib/auth";

interface Solicitacao {
  id: number;
  usuario_id: number;
  solicitada_em: string;
  nome: string;
  email: string;
  status_cadastro: string;
}

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ erro?: string }>(error)) {
    return error.response?.data?.erro
      ?? "Não foi possível acessar a API. Confira a conexão.";
  }

  return error instanceof Error ? error.message : "Não foi possível concluir a operação.";
}

export default function AdminScreen() {
  const router = useRouter();
  const [solicitacoes, setSolicitacoes] = useState<Solicitacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState<number | null>(null);

  const carregarSolicitacoes = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get<Solicitacao[]>("/v1/admin/solicitacoes");
      setSolicitacoes(data);
    } catch (error) {
      Alert.alert("Erro ao carregar cadastros", getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void carregarSolicitacoes();
  }, [carregarSolicitacoes]);

  async function decidir(solicitacao: Solicitacao, decisao: "aprovado" | "rejeitado") {
    const texto = decisao === "aprovado" ? "aprovar" : "rejeitar";

    Alert.alert(
      `${decisao === "aprovado" ? "Aprovar" : "Rejeitar"} cadastro`,
      `Deseja ${texto} o cadastro de ${solicitacao.nome}?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: decisao === "aprovado" ? "Aprovar" : "Rejeitar",
          style: decisao === "rejeitado" ? "destructive" : "default",
          onPress: async () => {
            try {
              setWorkingId(solicitacao.id);
              await api.post(
                `/v1/admin/solicitacoes/${solicitacao.id}/decisao`,
                {
                  decisao,
                  motivo: decisao === "rejeitado"
                    ? "Cadastro recusado pelo administrador."
                    : undefined,
                },
              );
              setSolicitacoes(current => current.filter(item => item.id !== solicitacao.id));
            } catch (error) {
              Alert.alert("Erro ao atualizar cadastro", getErrorMessage(error));
            } finally {
              setWorkingId(null);
            }
          },
        },
      ],
    );
  }

  return (
    <ScrollView
      style={styles.containerVerificacao}
      contentContainerStyle={localStyles.scrollContent}
    >
      <View style={styles.headerVerificacao}>
        <Text style={styles.headerTitleVerificacao}>Administração</Text>
      </View>

      <View style={localStyles.content}>
        <View style={localStyles.titleRow}>
          <Text style={localStyles.sectionTitle}>Cadastros para análise</Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => void carregarSolicitacoes()}
            disabled={loading}
          >
            <MaterialCommunityIcons name="refresh" size={24} color="#B00D58" />
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#B00D58" />
        ) : solicitacoes.length === 0 ? (
          <Text style={localStyles.empty}>Não há cadastros aguardando análise.</Text>
        ) : (
          solicitacoes.map(solicitacao => (
            <View key={solicitacao.id} style={localStyles.card}>
              <Text style={localStyles.name}>{solicitacao.nome}</Text>
              <Text style={localStyles.email}>{solicitacao.email}</Text>
              <Text style={localStyles.date}>
                Enviado em {new Date(solicitacao.solicitada_em).toLocaleDateString("pt-BR")}
              </Text>

              {workingId === solicitacao.id ? (
                <ActivityIndicator color="#B00D58" />
              ) : (
                <View style={localStyles.actions}>
                  <TouchableOpacity
                    style={localStyles.approveButton}
                    onPress={() => decidir(solicitacao, "aprovado")}
                  >
                    <Text style={localStyles.actionText}>Aprovar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={localStyles.rejectButton}
                    onPress={() => decidir(solicitacao, "rejeitado")}
                  >
                    <Text style={localStyles.actionText}>Rejeitar</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))
        )}

        <Text style={localStyles.disclaimer}>
          Esta tela revisa os dados cadastrais. Ela não valida documentos ou
          identidade biométrica.
        </Text>

        <TouchableOpacity
          style={styles.buttonVerificacao}
          onPress={() => {
            limparSessao();
            router.replace("/");
          }}
        >
          <Text style={styles.buttonText}>Sair da administração</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  content: {
    padding: 24,
    gap: 16,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    color: "#222",
    fontSize: 18,
    fontWeight: "700",
  },
  card: {
    padding: 16,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DDDDDD",
    gap: 8,
  },
  name: {
    color: "#222",
    fontSize: 16,
    fontWeight: "700",
  },
  email: {
    color: "#555",
    fontSize: 14,
  },
  date: {
    color: "#777",
    fontSize: 12,
    marginBottom: 8,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
  },
  approveButton: {
    flex: 1,
    backgroundColor: "#288653",
    paddingVertical: 12,
    borderRadius: 22,
    alignItems: "center",
  },
  rejectButton: {
    flex: 1,
    backgroundColor: "#B3261E",
    paddingVertical: 12,
    borderRadius: 22,
    alignItems: "center",
  },
  actionText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  empty: {
    color: "#555",
    textAlign: "center",
    padding: 24,
  },
  disclaimer: {
    color: "#666",
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
});
