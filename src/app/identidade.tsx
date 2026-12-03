import React, { useRef, useState } from "react";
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
import { CameraView, useCameraPermissions } from "expo-camera";
import type { CameraCapturedPicture } from "expo-camera";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import axios from "axios";
import { styles } from "../style";
import { ConsentCheckbox } from "../components/verification/ConsentCheckbox";
import { api } from "../services/api";

type CameraTarget = "rosto" | "documentoFrente" | "documentoVerso";

interface FotoCapturada {
  uri: string;
  base64: string;
}

type Capturas = Partial<Record<CameraTarget, FotoCapturada>>;

const cameraLabels: Record<CameraTarget, string> = {
  rosto: "Foto do rosto",
  documentoFrente: "Frente do documento",
  documentoVerso: "Verso do documento",
};

function getPreviewUri(photo: FotoCapturada) {
  return photo.uri.startsWith("data:")
    ? photo.uri
    : photo.uri.startsWith("file:")
      ? photo.uri
      : `data:image/jpeg;base64,${photo.base64}`;
}

export default function IdentidadeScreen() {
  const router = useRouter();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cameraTarget, setCameraTarget] = useState<CameraTarget | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [takingPhoto, setTakingPhoto] = useState(false);
  const [temporaryPhoto, setTemporaryPhoto] = useState<FotoCapturada | null>(null);
  const [captures, setCaptures] = useState<Capturas>({});

  async function abrirCamera(target: CameraTarget) {
    try {
      if (!permission?.granted) {
        const result = await requestPermission();
        if (!result.granted) {
          Alert.alert(
            "Acesso à câmera",
            "Permita o acesso à câmera nas configurações do dispositivo para fotografar o documento e o rosto.",
          );
          return;
        }
      }

      setTemporaryPhoto(null);
      setCameraReady(false);
      setCameraTarget(target);
    } catch (error) {
      Alert.alert(
        "Não foi possível abrir a câmera",
        error instanceof Error ? error.message : "Tente novamente.",
      );
    }
  }

  async function capturarFoto() {
    if (!cameraReady || takingPhoto || !cameraRef.current) return;

    try {
      setTakingPhoto(true);
      const picture: CameraCapturedPicture | undefined =
        await cameraRef.current.takePictureAsync({ quality: 0.65, base64: true });

      if (!picture?.base64) {
        throw new Error("Não foi possível processar a foto. Tente novamente.");
      }

      setTemporaryPhoto({ uri: picture.uri, base64: picture.base64 });
    } catch (error) {
      Alert.alert(
        "Erro ao capturar a foto",
        error instanceof Error ? error.message : "Tente novamente.",
      );
    } finally {
      setTakingPhoto(false);
    }
  }

  function confirmarFoto() {
    if (!cameraTarget || !temporaryPhoto) return;
    setCaptures(current => ({ ...current, [cameraTarget]: temporaryPhoto }));
    setCameraTarget(null);
    setTemporaryPhoto(null);
  }

  async function handleSubmit() {
    if (loading) return;

    if (!captures.documentoFrente || !captures.documentoVerso || !captures.rosto) {
      Alert.alert(
        "Fotos necessárias",
        "Fotografe a frente e o verso do documento e uma foto do rosto antes de continuar.",
      );
      return;
    }

    if (!consent) {
      Alert.alert(
        "Autorização necessária",
        "Leia e aceite a autorização para o uso temporário das fotos nesta verificação.",
      );
      return;
    }

    try {
      setLoading(true);
      const { data } = await api.post<{ solicitacaoId: number }>("/v1/verificacoes", {
        rosto: captures.rosto.base64,
        documentoFrente: captures.documentoFrente.base64,
        documentoVerso: captures.documentoVerso.base64,
        consentimento: true,
      });

      setCaptures({});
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

  if (cameraTarget) {
    return (
      <View style={localStyles.cameraScreen}>
        <View style={localStyles.cameraHeader}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Cancelar captura"
            onPress={() => setCameraTarget(null)}
            style={localStyles.iconButton}
          >
            <MaterialCommunityIcons name="close" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={localStyles.cameraTitle}>{cameraLabels[cameraTarget]}</Text>
          <View style={localStyles.iconButton} />
        </View>

        <View style={localStyles.cameraFrame}>
          {temporaryPhoto ? (
            <Image
              source={{ uri: getPreviewUri(temporaryPhoto) }}
              style={StyleSheet.absoluteFill}
              resizeMode="contain"
            />
          ) : permission?.granted ? (
            <CameraView
              key={cameraTarget}
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              facing={cameraTarget === "rosto" ? "front" : "back"}
              onCameraReady={() => setCameraReady(true)}
              onMountError={({ message }) => {
                Alert.alert("Câmera indisponível", message);
                setCameraTarget(null);
              }}
            />
          ) : (
            <ActivityIndicator size="large" color="#B00D58" />
          )}
        </View>

        <Text style={localStyles.cameraHint}>
          {temporaryPhoto
            ? "Confira a imagem antes de continuar."
            : cameraTarget === "rosto"
              ? "Posicione o rosto no centro e mantenha o ambiente bem iluminado."
              : "Enquadre todo o documento e evite reflexos ou sombras."}
        </Text>

        {temporaryPhoto ? (
          <View style={localStyles.cameraActions}>
            <TouchableOpacity
              style={localStyles.secondaryButton}
              onPress={() => {
                setTemporaryPhoto(null);
                setCameraReady(false);
              }}
            >
              <Text style={localStyles.secondaryButtonText}>Tirar novamente</Text>
            </TouchableOpacity>
            <TouchableOpacity style={localStyles.primaryButton} onPress={confirmarFoto}>
              <Text style={localStyles.primaryButtonText}>Usar esta foto</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={[localStyles.primaryButton, (!cameraReady || takingPhoto) && localStyles.disabledButton]}
            onPress={capturarFoto}
            disabled={!cameraReady || takingPhoto}
          >
            {takingPhoto ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={localStyles.primaryButtonText}>Tirar foto</Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    );
  }

  const documentComplete = Boolean(captures.documentoFrente && captures.documentoVerso);
  const allPhotosComplete = documentComplete && Boolean(captures.rosto);

  return (
    <ScrollView
      style={styles.containerVerificacao}
      contentContainerStyle={localStyles.scrollContent}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled
      overScrollMode="always"
    >
      <View style={localStyles.pageHeader}>
        <Text style={localStyles.pageHeaderTitle}>Verificação de identidade</Text>
      </View>

      <View style={localStyles.content}>
        <Text style={localStyles.description}>
          Fotografe a frente e o verso de um documento oficial e tire uma foto atual do
          seu rosto. A equipe responsável analisará as imagens para liberar o acesso.
        </Text>

        <View style={localStyles.cards}>
          <View style={localStyles.card}>
            <View style={localStyles.cardHeading}>
              <MaterialCommunityIcons name="card-account-details-outline" size={24} color="#B00D58" />
              <Text style={localStyles.cardTitle}>Identidade</Text>
            </View>
            <Text style={localStyles.cardDescription}>Documento oficial com foto</Text>

            {(["documentoFrente", "documentoVerso"] as const).map(target => {
              const photo = captures[target];
              return (
                <View key={target} style={localStyles.photoSlot}>
                  {photo ? (
                    <Image
                      source={{ uri: getPreviewUri(photo) }}
                      style={localStyles.documentPreview}
                      resizeMode="cover"
                    />
                  ) : (
                    <MaterialCommunityIcons name="image-outline" size={30} color="#777777" />
                  )}
                  <View style={localStyles.photoSlotFooter}>
                    <Text style={localStyles.photoLabel}>
                      {target === "documentoFrente" ? "Frente" : "Verso"}
                    </Text>
                    <TouchableOpacity
                      style={localStyles.captureButton}
                      onPress={() => void abrirCamera(target)}
                    >
                      <Text style={localStyles.captureButtonText}>
                        {photo ? "Refazer" : "Fotografar"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
            <Text style={localStyles.completion}>
              {documentComplete ? "Documento fotografado" : "Fotografe os dois lados"}
            </Text>
          </View>

          <View style={localStyles.card}>
            <View style={localStyles.cardHeading}>
              <MaterialCommunityIcons name="face-recognition" size={24} color="#B00D58" />
              <Text style={localStyles.cardTitle}>Rosto</Text>
            </View>
            <Text style={localStyles.cardDescription}>Foto atual, de frente e nítida</Text>

            <View style={localStyles.facePhotoSlot}>
              {captures.rosto ? (
                <Image
                  source={{ uri: getPreviewUri(captures.rosto) }}
                  style={localStyles.facePreview}
                  resizeMode="cover"
                />
              ) : (
                <MaterialCommunityIcons name="face-man-outline" size={56} color="#777777" />
              )}
            </View>
            <TouchableOpacity
              style={localStyles.captureButton}
              onPress={() => void abrirCamera("rosto")}
            >
              <Text style={localStyles.captureButtonText}>
                {captures.rosto ? "Refazer foto" : "Fotografar rosto"}
              </Text>
            </TouchableOpacity>
            <Text style={localStyles.completion}>
              {captures.rosto ? "Foto do rosto adicionada" : "Mantenha o rosto bem iluminado"}
            </Text>
          </View>
        </View>

        <ConsentCheckbox
          checked={consent}
          onChange={setConsent}
          onOpenTerms={() => router.push("/termosDeUso")}
        />

        <TouchableOpacity
          style={[
            localStyles.submitButton,
            (!allPhotosComplete || !consent || loading) && localStyles.disabledButton,
          ]}
          onPress={() => void handleSubmit()}
          disabled={!allPhotosComplete || !consent || loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={localStyles.primaryButtonText}>Enviar para verificação</Text>
          )}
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
  pageHeader: {
    backgroundColor: "#B00D58",
    paddingTop: 68,
    paddingBottom: 28,
    paddingHorizontal: 20,
    alignItems: "center",
    borderBottomLeftRadius: 48,
    borderBottomRightRadius: 48,
  },
  pageHeaderTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 24,
    gap: 18,
  },
  description: {
    color: "#DDDDDD",
    fontSize: 14,
    lineHeight: 21,
  },
  cards: {
    gap: 16,
  },
  card: {
    backgroundColor: "#1E1E1E",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#333333",
    padding: 16,
    gap: 10,
  },
  cardHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
  },
  cardDescription: {
    color: "#A0A0A0",
    fontSize: 13,
  },
  photoSlot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 76,
    padding: 8,
    borderRadius: 12,
    backgroundColor: "#121212",
  },
  documentPreview: {
    width: 82,
    height: 58,
    borderRadius: 6,
  },
  photoSlotFooter: {
    flex: 1,
    gap: 8,
  },
  photoLabel: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  captureButton: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#B00D58",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  captureButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
    textAlign: "center",
  },
  facePhotoSlot: {
    height: 152,
    borderRadius: 12,
    backgroundColor: "#121212",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  facePreview: {
    width: "100%",
    height: "100%",
  },
  completion: {
    color: "#A0A0A0",
    fontSize: 12,
  },
  submitButton: {
    alignItems: "center",
    backgroundColor: "#B00D58",
    paddingVertical: 15,
    borderRadius: 28,
    marginTop: 4,
  },
  primaryButton: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#B00D58",
    paddingVertical: 15,
    paddingHorizontal: 24,
    borderRadius: 28,
    minHeight: 50,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  secondaryButton: {
    alignItems: "center",
    backgroundColor: "#2A2A2A",
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 28,
    minHeight: 50,
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  disabledButton: {
    opacity: 0.5,
  },
  cameraScreen: {
    flex: 1,
    backgroundColor: "#121212",
    padding: 18,
    paddingTop: 50,
    gap: 16,
  },
  cameraHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  cameraTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
  },
  cameraFrame: {
    flex: 1,
    minHeight: 240,
    backgroundColor: "#1E1E1E",
    borderRadius: 16,
    overflow: "hidden",
  },
  cameraHint: {
    color: "#CCCCCC",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  cameraActions: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
});
