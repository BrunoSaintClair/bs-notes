# BS Notes 📝

Um blog pessoal e repositório de artigos criado com o intuito de compartilhar aprendizados e experiências sobre meus assuntos de interesse. O objetivo principal do projeto é funcionar como um espaço documental de conhecimento e, ao mesmo tempo, ajudar outras pessoas que buscam informações sobre esses temas, além de contar com um dicionário técnico integrado.



## 🛠 Tecnologias Utilizadas

### Frontend
- **React 19** com **TypeScript** e **Vite**
- **Tailwind CSS**
- **Google OAuth**
- **React Icons**

### Backend
- **Python 3** com **FastAPI**
- **SQLAlchemy**
- **Pydantic**
- **JWT**


## ✨ Funcionalidades

- **Autenticação Administrativa:** Login restrito via Google, gerando tokens JWT exclusivo para administradores da plataforma.
- **Blog (Posts):** Busca no texto completo, filtro por tag, sumário, tempo de leitura e artigos relacionados. Cada post tem um endereço permanente, que não muda com o título.
- **Dicionário:** Termos e definições em ordem alfabética, destacados automaticamente nos artigos em que aparecem.
- **Editor:** Imagens no texto, links, prévia e rascunho salvo automaticamente no navegador.
- **Compartilhamento:** Prévia própria de cada artigo em redes sociais, RSS (`/rss.xml`) e sitemap (`/sitemap.xml`).
- **Acessos:** O painel mostra quantas pessoas visitaram o site por dia e cada artigo, sem serviços externos e sem guardar dados pessoais.
- **Feedbacks:** As mensagens dos visitantes ficam salvas no painel, com aviso por e-mail. Se o envio falhar, a mensagem não se perde.
- **Painel de Administração:** Controle de acesso restrito para edição e deleção de conteúdos, escondido da interface pública.


## 📂 Estrutura do Projeto

```text
bs-notes/
├── backend/                  # API FastAPI e lógica de negócios
│   ├── config.py             # Variáveis de ambiente
│   ├── content.py            # Slug, busca e tempo de leitura
│   ├── database.py           # Configuração do banco
│   ├── dependencies.py       # Dependências de autenticação (verify_admin, etc)
│   ├── main.py               # Ponto de entrada e configuração do app FastAPI
│   ├── migrations.py         # Ajustes automáticos do banco ao iniciar
│   ├── monitoring.py         # Envio de erros ao Better Stack, sem dados pessoais
│   ├── models.py             # Modelos de banco de dados (SQLAlchemy)
│   ├── routers/              # Rotas da API separadas por contexto
│   ├── schemas.py            # Validações e tipagens de entrada/saída (Pydantic)
│   ├── spa.py                # HTML das páginas, com as meta tags de cada uma
│   ├── tests/                # Testes automatizados (pytest)
│   ├── requirements-prod.txt # Dependências de execução (usadas na imagem Docker)
│   └── requirements.txt      # Dependências de produção + ferramentas de desenvolvimento
│
└── frontend/                 # Interface
    ├── nginx.conf.template   # Servidor do container bsnotes-front
    ├── package.json          # Configuração de dependências
    └── src/
        ├── App.tsx           # Ponto de entrada do Frontend/Rotas Base
        ├── components/       # Componentes React
        └── services/         # Serviços de chamadas HTTP (API)
```

## 🐳 Containers em produção

O `Dockerfile` da raiz gera duas imagens a partir do mesmo build:

- **`bsnotes-front`** (Nginx, porta 80): recebe todas as requisições, entrega os arquivos estáticos e repassa o resto ao backend (`frontend/nginx.conf.template`).
- **`bsnotes-back`** (FastAPI, porta 8000): API, RSS, sitemap e o HTML das páginas, que sai com o título e a prévia de cada artigo.

No Nginx Proxy Manager, o destino é `bsnotes-front`, porta `80`.

## 🧪 Testes

Os testes do backend usam um PostgreSQL de verdade e **apagam os dados dele**. Use um banco separado:

```bash
cd backend
pip install -r requirements.txt
TEST_DATABASE_URL=postgresql://usuario:senha@localhost:5432/bs_notes_test python -m pytest
```

## 🚨 Monitoramento de erros

Com `SENTRY_DSN` definido, o backend avisa o [Better Stack](https://betterstack.com) quando há um erro não tratado ou quando o Google (login) ou o Resend (e-mail) falham. Vão só o tipo do erro e as linhas do código: a mensagem do erro, os dados da requisição e os de visitantes ficam no servidor. Sem a variável, nada é enviado.

Depois de configurar, envie um erro de teste com `docker exec bsnotes-back python monitoring.py`.
