import { Platform } from 'react-native';
import { getApiBaseUrl } from '../services/apiConfig';

export interface Contato {
  id?: string;
  nome: string;
  telefone?: string;
  parentesco?: string;
  [key: string]: any;
}

export interface RotaSalva {
  id?: string;
  titulo?: string;
  endereco?: string;
  tipo?: string;
  icone?: string;
  criadoEm?: string;
  // Campos legados para compatibilidade retroativa
  nome?: string;
  origem?: string;
  destino?: string;
  distancia?: string;
  [key: string]: any;
}

export interface PontoRisco {
  id: string;
  titulo: string;
  descricao: string;
  nivelRisco: 'baixo' | 'medio' | 'alto';
  latitude: number;
  longitude: number;
}

export interface Viagem {
  id: string;
  destino: string;
  origem?: string;
  rotaId?: string | null;
  status: 'em_andamento' | 'concluida' | 'cancelada';
  latitude?: number | null;
  longitude?: number | null;
  iniciadoEm: string;
}

export interface Dispositivo {
  id?: string;
  nome?: string;
  conectado: boolean;
  nivelBateria?: number;
  ultimoPing?: string;
  versaoFirmware?: string;
  codigoIdentificador?: string;
  pareadoEm?: string;
}

export interface AlertaPanico {
  id: string;
  tipo: string;
  dispositivoId: string;
  dispositivoNome: string;
  dataHora: string;
  status: string;
  localizacao?: {
    latitude: number;
    longitude: number;
  };
}

export interface PerfilUsuario {
  id: string | number;
  nome: string;
  email: string;
  contatos: Contato[];
  rotasSalvas: RotaSalva[];
  rotas?: RotaSalva[];
  viagens?: Viagem[];
  dispositivo?: Dispositivo | null;
  alertasPanico?: AlertaPanico[];
  criadoEm?: string;
  papel?: AccountRole;
  statusCadastro?: AccountStatus;
}

export type AccountRole = 'usuario' | 'admin';
export type AccountStatus = 'pendente' | 'em_analise' | 'aprovado' | 'rejeitado';

// Armazenamento em memória (persiste durante a sessão do app)
let tokenAtual: string | null = null;
let usuarioAtual: PerfilUsuario | null = null;

export function salvarToken(token: string | null) {
  tokenAtual = token;
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    if (token) {
      window.localStorage.setItem('medusa_token', token);
    } else {
      window.localStorage.removeItem('medusa_token');
    }
  }
}

export function obterToken(): string | null {
  if (tokenAtual) {
    return tokenAtual;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    const salvo = window.localStorage.getItem('medusa_token');
    if (salvo) {
      tokenAtual = salvo;
      return salvo;
    }
  }
  return null;
}

export function salvarUsuario(usuario: PerfilUsuario | null) {
  usuarioAtual = usuario;
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    if (usuario) {
      window.localStorage.setItem('medusa_usuario', JSON.stringify(usuario));
    } else {
      window.localStorage.removeItem('medusa_usuario');
    }
  }
}

export function obterUsuario(): PerfilUsuario | null {
  if (usuarioAtual) {
    return usuarioAtual;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    const salvo = window.localStorage.getItem('medusa_usuario');
    if (salvo) {
      try {
        usuarioAtual = JSON.parse(salvo);
        return usuarioAtual;
      } catch {}
    }
  }
  return null;
}

export function limparSessao() {
  salvarToken(null);
  salvarUsuario(null);
}

export async function requisicaoApi(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const baseUrl = getApiBaseUrl();

  if (!baseUrl) {
    throw new Error('API não configurada. Defina EXPO_PUBLIC_API_URL no arquivo .env.');
  }

  return fetch(`${baseUrl}${endpoint}`, options);
}

