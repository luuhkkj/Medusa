import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { limparSessao } from "../lib/auth";

export default function VerificacaoEnviadaScreen() {
  const router = useRouter();

  return (
    <View style={styles.containerVerificacao}>
      <View style={styles.headerVerificacao}>
        <Text style={styles.headerTitleVerificacao}>
          Cadastro enviado para análise
        </Text>
      </View>

      <View style={styles.contentVerificacao}>
        <View style={styles.iconContainerVerificacao}>
          <MaterialCommunityIcons
            name="check-circle-outline"
            size={90}
            color="#2E7D32"
          />
        </View>

        <Text style={styles.descriptionVerificacao}>
          Seu perfil foi enviado para análise. Você poderá acessar as
          funcionalidades da conta depois da aprovação do administrador.
        </Text>

        <TouchableOpacity
          style={styles.buttonVerificacao}
          onPress={() => {
            limparSessao();
            router.replace("/");
          }}
        >
          <Text style={styles.buttonText}>Ir para o login</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  containerVerificacao: {
    flex: 1,
    backgroundColor: "#fff",
  },
  headerVerificacao: {
    paddingTop: 60,
    paddingBottom: 24,
    alignItems: "center",
  },
  headerTitleVerificacao: {
    fontSize: 22,
    fontWeight: "700",
    color: "#222",
  },
  contentVerificacao: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  iconContainerVerificacao: {
    marginBottom: 24,
  },
  descriptionVerificacao: {
    textAlign: "center",
    color: "#555",
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 32,
  },
  buttonVerificacao: {
    backgroundColor: "#B00D58",
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 12,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "700",
  },
});