import React, { useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
//"CSS" 
import { styles } from '../style';
import axios from 'axios';
import { api } from '../services/api';
import { salvarToken, salvarUsuario, type PerfilUsuario } from '../lib/auth';

interface CadastroResponse {
  token: string;
  usuario: PerfilUsuario;
}

export default function Pagcadastro() {
  const router = useRouter();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmacao, setMostrarConfirmacao] = useState(false);
  const [carregando, setCarregando] = useState(false);

  const handleCadastrar = async () => {
    if (!nome.trim() || !email.trim() || !senha || !confirmarSenha) {
      Alert.alert('Atenção', 'Preencha todos os campos obrigatórios.');
      return;
    }

    if (senha !== confirmarSenha) {
      Alert.alert('Atenção', 'As senhas não conferem.');
      return;
    }

    if (senha.length < 12 || senha.length > 128) {
      Alert.alert('Atenção', 'A senha deve conter entre 12 e 128 caracteres.');
      return;
    }

    try {
      setCarregando(true);
      const { data } = await api.post<CadastroResponse>('/v1/auth/cadastro', {
        nome: nome.trim(),
        email: email.trim(),
        senha,
      });

      salvarToken(data.token);
      salvarUsuario(data.usuario);
      router.push('/identidade');
    } catch (erro) {
      const respostaErro = axios.isAxiosError<{ erro?: string }>(erro)
        ? erro.response?.data?.erro
        : undefined;
      const mensagem = respostaErro
        ?? (axios.isAxiosError(erro) && !erro.response
          ? 'Não foi possível conectar ao servidor. Verifique a configuração da API.'
          : 'Não foi possível realizar o cadastro. Tente novamente.');

      Alert.alert('Erro no cadastro', mensagem);
    } finally {
      setCarregando(false);
    }
  };

  const handleIrParaLogin = () => {
    router.push('/');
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
          <Text style={styles.headerTitle}>Cadastro</Text>
        </View>

        <View style={styles.formContainer}>

          <TextInput
            style={styles.input}
            placeholder="Nome"
            placeholderTextColor="#A0A0A0"
            value={nome}
            onChangeText={setNome}
            autoCapitalize="words"
            autoComplete="name"
            returnKeyType="next"
          />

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
              autoComplete="new-password"
              returnKeyType="done"
              onSubmitEditing={() => void handleCadastrar()}
            />
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
              onPress={() => setMostrarSenha(atual => !atual)}
            >
              <Feather name={mostrarSenha ? 'eye' : 'eye-off'} size={20} color="#A0A0A0" />
            </TouchableOpacity>
          </View>

          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Confirmar senha"
              placeholderTextColor="#A0A0A0"
              secureTextEntry={!mostrarConfirmacao}
              value={confirmarSenha}
              onChangeText={setConfirmarSenha}
              autoCapitalize="none"
              autoComplete="new-password"
              returnKeyType="done"
              onSubmitEditing={() => void handleCadastrar()}
            />
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={mostrarConfirmacao ? 'Ocultar confirmação de senha' : 'Mostrar confirmação de senha'}
              onPress={() => setMostrarConfirmacao(atual => !atual)}
            >
              <Feather name={mostrarConfirmacao ? 'eye' : 'eye-off'} size={20} color="#A0A0A0" />
            </TouchableOpacity>
          </View>

          {confirmarSenha.length > 0 && confirmarSenha !== senha ? (
            <Text style={styles.passwordError}>Senha não confere</Text>
          ) : null}

          <TouchableOpacity
            style={[styles.button, carregando && { opacity: 0.7 }]}
            onPress={handleCadastrar}
            disabled={carregando}
          >
            {carregando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Cadastrar</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkButton} onPress={handleIrParaLogin}>
            <Text style={styles.linkText}>Já tem conta? Faça Login</Text>
          </TouchableOpacity>
        </View>
      </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}