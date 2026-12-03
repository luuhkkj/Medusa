import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { styles } from "../style";

const sections = [
  {
    title: "1. Apresentação",
    paragraphs: [
      "Esta Política de Privacidade tem como objetivo explicar como o aplicativo Medusa realiza o tratamento de dados pessoais de seus usuários, quais informações podem ser coletadas, para quais finalidades são utilizadas e quais medidas são adotadas para protegê-las.",
      "O Medusa é um projeto desenvolvido com a finalidade de oferecer funcionalidades relacionadas à segurança e ao acompanhamento de usuários, incluindo gerenciamento de contas, análise de cadastros e funcionalidades de monitoramento planejadas para versões futuras.",
      "Ao utilizar o aplicativo, o usuário declara estar ciente das disposições desta Política de Privacidade.",
      "O tratamento de dados pessoais deverá observar a Lei nº 13.709/2018 — Lei Geral de Proteção de Dados Pessoais (LGPD).",
    ],
  },
  {
    title: "2. Dados pessoais tratados",
    paragraphs: ["O Medusa poderá tratar as seguintes categorias de dados, conforme as funcionalidades efetivamente disponibilizadas:"],
    subsections: [
      {
        title: "2.1. Dados de cadastro",
        paragraphs: [
          "Durante o processo de criação de uma conta, poderão ser solicitadas informações necessárias para identificar e gerenciar o usuário, como:",
        ],
        bullets: [
          "Nome e informações de identificação fornecidas no cadastro;",
          "Endereço de e-mail;",
          "Informações de contato, quando solicitadas;",
          "Credenciais de acesso;",
          "Informações complementares fornecidas no perfil do usuário.",
        ],
      },
      {
        title: "2.2. Dados de utilização",
        paragraphs: ["Durante a utilização do aplicativo, poderão ser tratados:"],
        bullets: [
          "Informações relacionadas à conta e ao seu status de aprovação;",
          "Dados enviados pelo usuário para atualização do perfil;",
          "Registros necessários para o funcionamento e a segurança do sistema;",
          "Informações relacionadas às solicitações de cadastro e aprovação administrativa.",
        ],
      },
      {
        title: "2.3. Dados de localização e monitoramento",
        paragraphs: [
          "O projeto prevê funcionalidades futuras relacionadas ao rastreamento de localização, monitoramento de trajetos e utilização de dispositivos externos.",
          "Entretanto, essas funcionalidades ainda não estão disponíveis na versão atual do aplicativo.",
          "Caso sejam implementadas, esta Política deverá ser atualizada para explicar quais dados serão coletados, quando a coleta ocorrerá, suas finalidades, duração do armazenamento e condições de compartilhamento.",
          "O acesso à localização dependerá das permissões necessárias concedidas pelo usuário, quando aplicável.",
        ],
      },
      {
        title: "2.4. Bluetooth e dispositivos externos",
        paragraphs: [
          "O projeto também prevê integração com dispositivos externos por meio de Bluetooth.",
          "Essa funcionalidade ainda depende de implementação e definição dos protocolos de comunicação dos equipamentos compatíveis.",
          "Nenhum tratamento de dados decorrente dessa integração deverá ser considerado ativo enquanto a funcionalidade não estiver efetivamente disponibilizada.",
        ],
      },
    ],
  },
  {
    title: "3. Finalidades do tratamento",
    paragraphs: ["Os dados pessoais tratados pelo Medusa poderão ser utilizados para:"],
    bullets: [
      "Permitir a criação e o gerenciamento de contas;",
      "Realizar a autenticação dos usuários;",
      "Permitir a atualização das informações de perfil;",
      "Realizar a análise e aprovação de novos cadastros;",
      "Garantir o funcionamento adequado do aplicativo;",
      "Identificar e prevenir acessos não autorizados;",
      "Manter registros administrativos necessários à segurança e à integridade do sistema;",
      "Atender obrigações legais e regulatórias, quando aplicáveis.",
    ],
    closing: "Os dados não deverão ser utilizados para finalidades incompatíveis com aquelas informadas ao usuário.",
  },
  {
    title: "4. Compartilhamento de dados",
    paragraphs: [
      "O Medusa não deverá comercializar dados pessoais de seus usuários.",
      "O compartilhamento de informações poderá ocorrer somente quando necessário para:",
    ],
    bullets: [
      "Operação e manutenção da infraestrutura do sistema;",
      "Cumprimento de obrigações legais ou determinações de autoridades competentes;",
      "Proteção dos direitos, da segurança e da integridade dos usuários e do próprio sistema;",
      "Execução de funcionalidades que dependam de serviços externos, caso sejam implementados.",
    ],
    closing: "Quando houver compartilhamento com terceiros, deverão ser observadas as exigências da LGPD e as medidas necessárias para proteger as informações. O acesso administrativo aos dados deverá ser limitado às pessoas autorizadas e às atividades necessárias para a gestão do sistema.",
  },
  {
    title: "5. Armazenamento e segurança das informações",
    paragraphs: [
      "As informações utilizadas pelo Medusa são armazenadas na infraestrutura de banco de dados configurada para o funcionamento do sistema.",
      "O projeto utiliza MySQL para armazenamento das informações e uma API responsável pela comunicação entre o aplicativo e o servidor.",
      "São previstas medidas de segurança, incluindo:",
    ],
    bullets: [
      "Controle de acesso às funcionalidades administrativas;",
      "Autenticação de usuários;",
      "Restrição de acesso às informações conforme as permissões disponíveis;",
      "Proteção das credenciais de acesso;",
      "Medidas para prevenir acessos não autorizados;",
      "Manutenção e atualização dos componentes utilizados pelo sistema.",
    ],
    closing: "Nenhum sistema é completamente livre de riscos. Por esse motivo, são necessárias medidas contínuas de prevenção, monitoramento e correção de vulnerabilidades.",
  },
  {
    title: "6. Armazenamento e retenção dos dados",
    paragraphs: [
      "Os dados pessoais serão mantidos pelo período necessário para cumprir as finalidades que justificaram sua coleta.",
      "A exclusão ou anonimização poderá ocorrer quando:",
    ],
    bullets: [
      "A finalidade do tratamento for alcançada;",
      "Os dados deixarem de ser necessários;",
      "O usuário solicitar a exclusão, quando aplicável;",
      "Não existir outra hipótese legal que justifique a conservação das informações.",
    ],
    closing: "Alguns registros poderão ser mantidos pelo período exigido por obrigações legais ou regulatórias, ou para o exercício regular de direitos.",
  },
  {
    title: "7. Direitos dos titulares",
    paragraphs: ["Nos termos da LGPD, o usuário poderá exercer seus direitos relacionados aos dados pessoais, incluindo:"],
    bullets: [
      "Confirmação da existência de tratamento;",
      "Acesso aos dados pessoais;",
      "Correção de informações incompletas, inexatas ou desatualizadas;",
      "Solicitação de anonimização, bloqueio ou eliminação de dados desnecessários ou tratados em desconformidade com a legislação;",
      "Solicitação de portabilidade, quando aplicável;",
      "Informação sobre o compartilhamento de dados;",
      "Revogação do consentimento, quando essa for a base legal utilizada;",
      "Solicitação de eliminação dos dados tratados com base no consentimento, observadas as exceções legais.",
    ],
    closing: "As solicitações deverão ser encaminhadas pelos canais de contato disponibilizados pelo responsável pelo projeto.",
  },
  {
    title: "8. Dados de menores de idade",
    paragraphs: [
      "Caso o aplicativo seja disponibilizado a crianças ou adolescentes, o tratamento de seus dados pessoais deverá observar as disposições específicas da LGPD, especialmente o princípio do melhor interesse e as exigências aplicáveis à faixa etária.",
      "Quando necessário, deverão ser adotadas medidas para obtenção das autorizações legalmente exigidas dos responsáveis.",
    ],
  },
  {
    title: "9. Permissões do dispositivo",
    paragraphs: ["Algumas funcionalidades futuras poderão depender de permissões concedidas pelo próprio sistema operacional do dispositivo, como:"],
    bullets: [
      "Localização;",
      "Bluetooth;",
      "Notificações;",
      "Outros recursos necessários à execução de funcionalidades específicas.",
    ],
    closing: "A concessão de uma permissão deverá estar relacionada à finalidade informada ao usuário. A disponibilidade dessas permissões não significa que todos os recursos estejam ativos na versão atual do Medusa.",
  },
  {
    title: "10. Alterações nesta Política",
    paragraphs: [
      "Esta Política de Privacidade poderá ser atualizada para refletir alterações nas funcionalidades do Medusa, mudanças na forma de tratamento dos dados ou adequações às exigências legais.",
      "Sempre que houver alterações relevantes, a versão atualizada deverá ser disponibilizada aos usuários por meio dos canais oficiais do projeto.",
      "Recomenda-se que os usuários consultem periodicamente este documento.",
    ],
  },
  {
    title: "11. Contato",
    paragraphs: [
      "Para dúvidas, solicitações ou esclarecimentos relacionados ao tratamento de dados pessoais, o usuário poderá entrar em contato com o responsável pelo projeto por meio do seguinte canal:",
      "Responsável pelo tratamento: Medusa\nE-mail de contato: MedusaContato@medusa.com\nProjeto: Medusa",
    ],
  },
  {
    title: "12. Disposições finais",
    paragraphs: [
      "Esta Política de Privacidade busca estabelecer transparência sobre o tratamento de dados pessoais realizado pelo Medusa.",
      "A utilização do aplicativo deverá respeitar os princípios da finalidade, adequação, necessidade, transparência, segurança, prevenção e responsabilização previstos na Lei Geral de Proteção de Dados Pessoais.",
      "O tratamento de dados deverá ocorrer somente dentro das finalidades informadas e das hipóteses legais aplicáveis.",
    ],
  },
];

interface DocumentSection {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  closing?: string;
  subsections?: DocumentSection[];
}

function SectionContent({ section, nested = false }: { section: DocumentSection; nested?: boolean }) {
  return (
    <View style={nested ? localStyles.subsection : localStyles.section}>
      <Text style={nested ? localStyles.subheading : localStyles.heading}>
        {section.title}
      </Text>
      {section.paragraphs?.map((paragraph, index) => (
        <Text key={`${section.title}-paragraph-${index}`} style={localStyles.paragraph}>
          {paragraph}
        </Text>
      ))}
      {section.bullets?.map((bullet, index) => (
        <Text key={`${section.title}-bullet-${index}`} style={localStyles.bullet}>
          {"\u2022"} {bullet}
        </Text>
      ))}
      {section.closing && <Text style={localStyles.paragraph}>{section.closing}</Text>}
      {section.subsections?.map(subsection => (
        <SectionContent key={subsection.title} section={subsection} nested />
      ))}
    </View>
  );
}

export default function TermosDeUsoScreen() {
  const router = useRouter();

  return (
    <View style={styles.containerVerificacao}>
      <View style={localStyles.header}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Voltar para a verificação de identidade"
          style={localStyles.backButton}
          onPress={() => router.back()}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={localStyles.headerTitle}>Termos de Uso</Text>
      </View>

      <ScrollView
        style={localStyles.documentScroll}
        contentContainerStyle={localStyles.documentContent}
      >
        <Text style={localStyles.documentTitle}>POLÍTICA DE PRIVACIDADE — MEDUSA</Text>
        <Text style={localStyles.metadata}>Última atualização: 03 de dezembro de 2026</Text>
        <Text style={localStyles.metadata}>Versão: 1.0</Text>
        <Text style={localStyles.notice}>
          O documento enviado como “Termos de Uso.pdf” está intitulado como Política de
          Privacidade.
        </Text>
        {sections.map(section => (
          <SectionContent key={section.title} section={section} />
        ))}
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
    fontSize: 20,
    fontWeight: "700",
  },
  documentScroll: {
    flex: 1,
  },
  documentContent: {
    padding: 20,
    paddingBottom: 40,
  },
  documentTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "700",
    lineHeight: 28,
    marginBottom: 8,
  },
  metadata: {
    color: "#AAAAAA",
    fontSize: 13,
    marginBottom: 4,
  },
  notice: {
    color: "#F2C6D9",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 14,
    marginBottom: 10,
  },
  section: {
    marginTop: 20,
  },
  subsection: {
    marginTop: 16,
    paddingLeft: 8,
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 8,
  },
  subheading: {
    color: "#F06BA6",
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 6,
  },
  paragraph: {
    color: "#DDDDDD",
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 10,
  },
  bullet: {
    color: "#DDDDDD",
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 6,
    paddingLeft: 8,
  },
});
