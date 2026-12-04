# Medusa

Aplicativo mobile de segurança pessoal. O Medusa permite que usuários verificados salvem seus trajetos, consultem rotas avaliadas pela comunidade e, futuramente, se conectem a um dispositivo físico com botão de pânico.

## Links do projeto

- [Documento do projeto](https://1drv.ms/w/c/1a044c10213a57c0/IQC4JrlPJG-TQq-Gmqpk--MpAbbj1JqninG5I7FQpYcKP_4?e=VYzLEP)
- [Protótipo no Figma](https://www.figma.com/design/ZXcCiMfcbiHbZCVrzupsFf/Untitled?node-id=0-1&t=UkrTs1gQwKNHxakP-1)
- [Quadro no Trello](https://trello.com/invite/b/6a88bfec7184d412fb865fee/ATTI81972489f4ad4caede60acc786cfa354B0F56B25/medusa)

## Funcionalidades

- **Cadastro com verificação de identidade:** envio de foto do rosto e do documento (frente e verso), com consentimento registrado.
- **Aprovação por administrador:** contas novas ficam "em análise" e só acessam o restante do app depois de aprovadas. Toda decisão é registrada em uma tabela de auditoria.
- **Rotas salvas:** o usuário registra e gerencia seus trajetos.
- **Rotas avaliadas:** a API consulta rotas marcadas como perigosas (`rotas_aprendidas` e `pontos_rota`). Sem dados avaliados, a lista fica vazia e nenhum local fictício é exibido.
- **Conexão de dispositivo:** tela para pareamento do dispositivo (ainda indisponível, veja o escopo abaixo).

## Tecnologias

| Camada | Tecnologias |
|---|---|
| App | React Native, Expo (Expo Router), TypeScript, Expo Camera |
| API | Node.js, Express, Helmet, express-rate-limit |
| Banco de dados | MySQL (`mysql2`) |

## Estrutura do repositório

```
├── src/
│   ├── app/          # Telas (Expo Router): cadastro, identidade, rotas, perfil, admin etc.
│   ├── components/   # Componentes reutilizáveis
│   ├── lib/          # Utilitários
│   ├── services/     # Comunicação com a API
│   └── style.ts      # Estilos
├── server/
│   ├── server.cjs        # API Express
│   ├── database.cjs      # Conexão com o MySQL
│   ├── create-admin.cjs  # Criação do primeiro administrador
│   ├── schema-medusa.sql # Esquema do banco
│   ├── migration-*.sql   # Migrações
│   └── test_*.cjs        # Scripts de teste da API
├── assets/
├── .env.example
└── package.json
```

## Como rodar localmente

### Pré-requisitos

- Node.js e npm
- MySQL em execução (por exemplo, com o MySQL Workbench)
- Expo Go no celular ou um emulador Android/iOS

### 1. Instalar dependências

```sh
npm install
```

### 2. Configurar o banco de dados

1. Inicie o MySQL e execute o script `server/schema-medusa.sql` (por exemplo, no MySQL Workbench). Ele cria o banco `medusa` e as tabelas.
2. Se o seu banco foi criado a partir de uma versão anterior do esquema, execute também `server/migration-aprovacao.sql` **uma única vez**. Ela adiciona papéis, estados de aprovação e as tabelas de solicitações e auditoria.

### 3. Configurar variáveis de ambiente

Copie `.env.example` para `.env` e preencha as credenciais do MySQL. **Não versione o `.env`**; o `.gitignore` já o exclui.

O `.env.example` usa `http://10.0.2.2:3333`, endereço adequado ao emulador Android. Em desenvolvimento, o app substitui endereços locais pelo host do servidor Expo. Se a conexão pelo celular falhar, defina `EXPO_PUBLIC_API_URL` com o IPv4 do computador, por exemplo `http://192.168.0.20:3333`.

### 4. Criar o primeiro administrador

Defina `ADMIN_EMAIL` e `ADMIN_PASSWORD` no `.env` (senha com no mínimo 12 caracteres) e execute:

```sh
npm run admin:create
```

O comando cria uma conta administrativa já aprovada e não imprime a senha. Entre no app com esse e-mail e senha para abrir a tela de análise de cadastros.

### 5. Iniciar a API

```sh
npm run server
```

A API escuta na porta `3333` em todas as interfaces.

### 6. Iniciar o app

Em outro terminal:

```sh
npm start
```

Para testar em um celular físico, conecte celular e computador à mesma rede Wi-Fi e abra o QR code do Expo. Se o celular não conseguir conectar, libere a porta `3333` no Firewall do Windows.

Também é possível usar `npm run android`, `npm run ios` ou `npm run web`.

> **Segurança:** o banco MySQL deve permanecer local e não deve ser exposto à rede. Use HTTPS e uma hospedagem segura antes de disponibilizar o sistema fora da rede local.

## Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm start` | Inicia o Expo |
| `npm run android` / `ios` / `web` | Inicia o Expo na plataforma escolhida |
| `npm run server` | Inicia a API na porta 3333 |
| `npm run admin:create` | Cria o primeiro administrador |


## Licença

Distribuído sob a licença descrita no arquivo [LICENSE](LICENSE).
