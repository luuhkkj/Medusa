import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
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

interface DocumentosVerificacao {
  rosto: string;
  documentoFrente: string;
  documentoVerso: string;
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
  const [documentos, setDocumentos] = useState<Record<number, DocumentosVerificacao>>({});
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingDocumentsId, setLoadingDocumentsId] = useState<number | null>(null);
  const [workingId, setWorkingId] = useState<number | null>(null);

  const carregarSolicitacoes = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const { data } = await api.get<Solicitacao[]>("/v1/admin/solicitacoes");
      setSolicitacoes(data);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void carregarSolicitacoes();
  }, [carregarSolicitacoes]);

  async function alternarDocumentos(solicitacaoId: number) {
    if (expandedId === solicitacaoId) {
      setExpandedId(null);
      return;
    }

    setExpandedId(solicitacaoId);
    if (documentos[solicitacaoId]) return;

    try {
      setLoadingDocumentsId(solicitacaoId);
      const { data } = await api.get<DocumentosVerificacao>(
        `/v1/admin/solicitacoes/${solicitacaoId}/documentos`,
      );
      setDocumentos(current => ({ ...current, [solicitacaoId]: data }));
    } catch (error) {
      setExpandedId(null);
      Alert.alert("Não foi possível abrir as fotos", getErrorMessage(error));
    } finally {
      setLoadingDocumentsId(null);
    }
  }

  async function decidir(
    solicitacao: Solicitacao,
    decisao: "aprovado" | "rejeitado",
  ) {
    const texto = decisao === "aprovado" ? "aprovar" : "rejeitar";

    Alert.alert(
      `${decisao === "aprovado" ? "Aprovar" : "Rejeitar"} cadastro`,
      `Deseja ${texto} o cadastro de ${solicitacao.nome}? As fotos serão excluídas após a decisão.`,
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
              setDocumentos(current => {
                const next = { ...current };
                delete next[solicitacao.id];
                return next;
              });
              setExpandedId(null);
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
    <View style={styles.containerVerificacao}>
      <View style={localStyles.header}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Voltar para a tela inicial"
          style={localStyles.backButton}
          onPress={() => router.replace("/telaInicial")}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={localStyles.headerTitle}>Verificações</Text>
      </View>

      <ScrollView
        contentContainerStyle={localStyles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={localStyles.titleRow}>
          <View>
            <Text style={localStyles.sectionTitle}>Cadastros pendentes</Text>
            {!loading && !loadError && (
              <Text style={localStyles.subtitle}>
                {solicitacoes.length === 1
                  ? "1 cadastro aguardando análise"
                  : `${solicitacoes.length} cadastros aguardando análise`}
              </Text>
            )}
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Atualizar cadastros"
            onPress={() => void carregarSolicitacoes()}
            disabled={loading}
          >
            <MaterialCommunityIcons name="refresh" size={24} color="#E65A97" />
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#B00D58" />
        ) : loadError ? (
          <View style={localStyles.messageCard}>
            <Text style={localStyles.messageText}>{loadError}</Text>
            <TouchableOpacity
              style={localStyles.retryButton}
              onPress={() => void carregarSolicitacoes()}
            >
              <Text style={localStyles.actionText}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        ) : solicitacoes.length === 0 ? (
          <Text style={localStyles.empty}>Não há cadastros aguardando análise.</Text>
        ) : (
          solicitacoes.map(solicitacao => {
            const isExpanded = expandedId === solicitacao.id;
            const photos = documentos[solicitacao.id];

            return (
              <View key={solicitacao.id} style={localStyles.card}>
                <Text style={localStyles.name}>{solicitacao.nome}</Text>
                <Text style={localStyles.email}>{solicitacao.email}</Text>
                <Text style={localStyles.date}>
                  Enviado em {new Date(solicitacao.solicitada_em).toLocaleDateString("pt-BR")}
                </Text>

                <TouchableOpacity
                  style={localStyles.viewPhotosButton}
                  onPress={() => void alternarDocumentos(solicitacao.id)}
                  disabled={loadingDocumentsId === solicitacao.id}
                >
                  {loadingDocumentsId === solicitacao.id ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <MaterialCommunityIcons name="image-search-outline" size={18} color="#FFFFFF" />
                      <Text style={localStyles.actionText}>
                        {isExpanded ? "Ocultar fotos" : "Ver documento e rosto"}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                {isExpanded && photos && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={localStyles.photoItem}>
                      <Text style={localStyles.photoTitle}>Frente do documento</Text>
                      <Image
                        source={{ uri: `data:image/jpeg;base64,${photos.documentoFrente}` }}
                        style={localStyles.documentImage}
                        resizeMode="contain"
                      />
                    </View>
                    <View style={localStyles.photoItem}>
                      <Text style={localStyles.photoTitle}>Verso do documento</Text>
                      <Image
                        source={{ uri: `data:image/jpeg;base64,${photos.documentoVerso}` }}
                        style={localStyles.documentImage}
                        resizeMode="contain"
                      />
                    </View>
                    <View style={localStyles.photoItem}>
                      <Text style={localStyles.photoTitle}>Foto do rosto</Text>
                      <Image
                        source={{ uri: `data:image/jpeg;base64,${photos.rosto}` }}
                        style={localStyles.faceImage}
                        resizeMode="cover"
                      />
                    </View>
                  </ScrollView>
                )}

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
            );
          })
        )}

        <TouchableOpacity
          style={localStyles.logoutButton}
          onPress={() => {
            limparSessao();
            router.replace("/");
          }}
        >
          <Text style={localStyles.logoutText}>Sair da administração</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const localStyles = StyleSheet.create({
  header: {
    minHeight: 76,
    paddingTop: 32,
    paddingHorizontal: 20,
    backgroundColor: "#B00D58",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  backButton: {
    position: "absolute",
    left: 16,
    bottom: 14,
    padding: 6,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "700",
  },
  content: {
    padding: 20,
    paddingBottom: 36,
    gap: 16,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
  },
  subtitle: {
    color: "#A0A0A0",
    fontSize: 13,
    marginTop: 4,
  },
  card: {
    padding: 16,
    borderRadius: 14,
    backgroundColor: "#1E1E1E",
    borderWidth: 1,
    borderColor: "#333333",
    gap: 10,
  },
  name: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  email: {
    color: "#BBBBBB",
    fontSize: 14,
  },
  date: {
    color: "#888888",
    fontSize: 12,
    marginBottom: 4,
  },
  viewPhotosButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#343434",
    borderRadius: 22,
    paddingHorizontal: 12,
  },
  photoItem: {
    width: 220,
    gap: 8,
    marginRight: 12,
  },
  photoTitle: {
    color: "#DDDDDD",
    fontSize: 12,
    fontWeight: "600",
  },
  documentImage: {
    width: 220,
    height: 150,
    borderRadius: 8,
    backgroundColor: "#121212",
  },
  faceImage: {
    width: 120,
    height: 150,
    borderRadius: 8,
    backgroundColor: "#121212",
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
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
    color: "#BBBBBB",
    textAlign: "center",
    padding: 24,
  },
  messageCard: {
    padding: 16,
    borderRadius: 14,
    backgroundColor: "#1E1E1E",
    gap: 12,
  },
  messageText: {
    color: "#DDDDDD",
    lineHeight: 20,
  },
  retryButton: {
    alignItems: "center",
    backgroundColor: "#B00D58",
    padding: 12,
    borderRadius: 22,
  },
  logoutButton: {
    alignItems: "center",
    paddingVertical: 14,
  },
  logoutText: {
    color: "#BBBBBB",
    fontSize: 14,
    fontWeight: "600",
  },
});
