import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
//"CSS"
import { styles } from '../style';
import { salvarToken, salvarUsuario } from '../lib/auth';
import type { PerfilUsuario } from '../lib/auth';
import { api } from '../services/api';
import axios from 'axios';

interface LoginResponse {
  token?: string;
  usuario?: PerfilUsuario;
}

export default function LoginScreen() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);

  // Ir para a tela inicial após login com sucesso
  const handleEntrar = async () => {
    if (!email.trim() || !senha) {
      Alert.alert('Atenção', 'Informe seu e-mail e senha para entrar.');
      return;
    }

    try {
      setCarregando(true);
      const { data: dados } = await api.post<LoginResponse>(
        '/v1/auth/login',
        {
          email: email.trim(),
          senha,
        },
      );

      if (dados.token) {
        salvarToken(dados.token);
      }
      if (dados.usuario) {
        salvarUsuario(dados.usuario);
      }

      router.replace('/telaInicial');
    } catch (erro) {
      const respostaErro = axios.isAxiosError<{ erro?: string }>(erro)
        ? erro.response?.data?.erro
        : undefined;
      const falhaApi = axios.isAxiosError(erro) && Boolean(erro.response);

      Alert.alert(
        falhaApi ? 'Erro no login' : 'Erro de conexão',
        respostaErro
          ?? (falhaApi
            ? 'Falha ao autenticar. Verifique suas credenciais.'
            : 'Não foi possível conectar ao servidor. Verifique a configuração da API.'),
      );
    } finally {
      setCarregando(false);
    }
  };

  // Ir para a pag cadastro *tá la no final do código*
  const handleIrParaCadastro = () => {
    router.push('/cadastro');
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#121212' }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Login</Text>
          </View>

          <View style={styles.formContainer}>

            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor="#A0A0A0"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              returnKeyType="next"
            />

            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Senha"
                placeholderTextColor="#A0A0A0"
                secureTextEntry={!mostrarSenha}
                value={senha}
                onChangeText={setSenha}
                autoCapitalize="none"
                autoComplete="current-password"
                returnKeyType="done"
                onSubmitEditing={() => void handleEntrar()}
              />
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                onPress={() => setMostrarSenha(atual => !atual)}
              >
                <Feather name={mostrarSenha ? 'eye' : 'eye-off'} size={20} color="#A0A0A0" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.button, carregando && { opacity: 0.7 }]}
              onPress={handleEntrar}
              disabled={carregando}
            >
              {carregando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>Entrar</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.linkButton} onPress={handleIrParaCadastro}>
              <Text style={styles.linkText}>Ainda não cadastrado? Clique aqui</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}