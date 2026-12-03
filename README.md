Documento do projeto:
https://1drv.ms/w/c/1a044c10213a57c0/IQC4JrlPJG-TQq-Gmqpk--MpAbbj1JqninG5I7FQpYcKP_4?e=VYzLEP

Figma:
https://www.figma.com/design/ZXcCiMfcbiHbZCVrzupsFf/Untitled?node-id=0-1&t=UkrTs1gQwKNHxakP-1 

Trello:
https://trello.com/invite/b/6a88bfec7184d412fb865fee/ATTI81972489f4ad4caede60acc786cfa354B0F56B25/medusa

## Backend local (MySQL)

1. Inicie o MySQL e execute no MySQL Workbench o script `Banco de Dados Medusa.txt`.
   Ele cria o banco `medusa` e as tabelas originais.
2. Execute `server/migration-aprovacao.sql` uma única vez no mesmo banco. A migração
   adiciona papéis e estados de aprovação e cria as tabelas de solicitações e auditoria.
3. Copie `.env.example` para `.env` e preencha as credenciais do MySQL. Não versione
   o `.env`; o `.gitignore` já o exclui.
4. Com o MySQL ligado, inicie a API em um terminal:

   ```sh
   npm run server
   ```

5. Em outro terminal, inicie o Expo com `npm start`. Para testar em um celular físico,
   conecte celular e computador à mesma rede Wi-Fi e abra o QR code do Expo. A API
   escuta na porta `3333` em todas as interfaces; permita essa porta no Firewall do
   Windows se o celular não conseguir conectar. O banco MySQL continua local e não
   deve ser exposto à rede.

O `.env.example` usa `http://10.0.2.2:3333`, útil no emulador Android. Durante o
desenvolvimento, o app substitui endereços locais pelo host do servidor Expo; se a
conexão pelo celular falhar, configure `EXPO_PUBLIC_API_URL` com o IPv4 do computador,
por exemplo `http://192.168.0.20:3333`. Use HTTPS e uma hospedagem segura antes de
disponibilizar o sistema fora da rede local.

### Criar o primeiro administrador

Defina `ADMIN_EMAIL` e `ADMIN_PASSWORD` no `.env` (senha com pelo menos 12 caracteres)
e execute:

```sh
npm run admin:create
```

O comando cria uma conta administrativa aprovada e não imprime a senha. Entre no app
com esse e-mail e senha para abrir a tela de análise de cadastros. Contas novas só
conseguem acessar o restante do app depois que um administrador aprovar o perfil.

### Escopo atual e itens que ainda faltam

- A análise administrativa revisa nome e e-mail; não há envio ou validação de
  documentos, selfie ou biometria.
- As rotas salvas são persistidas em `rotas_salvas`. Os pontos de risco são lidos de
  `rotas_aprendidas` e `pontos_rota`; sem dados avaliados, a lista fica vazia e não
  aparecem locais fictícios.
- Ainda não há endpoint para registrar avaliações de segurança ou calcular consenso
  das avaliações; por enquanto a API só consulta rotas já marcadas como perigosas.
- O trajeto é apenas registrado no backend. Rastreamento GPS, notificações de
  emergência e monitoramento em tempo real ainda não estão integrados.
- O pareamento Bluetooth e o botão de pânico ficam indisponíveis até existir o
  dispositivo e serem definidos o protocolo, o formato dos eventos e a integração
  com o app.
- O esquema original não define contatos de emergência nem dados de viagens e
  dispositivos. Esses dados de apoio ficam por enquanto na coluna JSON `usuario.dados_app`;
  para produção, convém definir tabelas e regras de retenção/acesso específicas.
- As sessões de login ficam em memória e expiram quando o processo da API reinicia.
  O token do app também não é persistido no armazenamento seguro do celular.
- `pontos_rota` usa `rota_id` com `tipo_rota` e não possui chave estrangeira para as
  duas tabelas de rota. A integridade desse relacionamento precisa ser garantida pela
  aplicação ou revisada na próxima versão do esquema.
