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
- **Acessos:** O painel mostra quantas pessoas visitaram o site e cada artigo, sem serviços externos e sem guardar dados pessoais.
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
│   ├── models.py             # Modelos de banco de dados (SQLAlchemy)
│   ├── routers/              # Rotas da API separadas por contexto
│   ├── schemas.py            # Validações e tipagens de entrada/saída (Pydantic)
│   ├── spa.py                # Entrega do frontend e meta tags de cada página
│   ├── requirements-prod.txt # Dependências de execução (usadas na imagem Docker)
│   └── requirements.txt      # Dependências de produção + ferramentas de desenvolvimento
│
└── frontend/                 # Interface
    ├── package.json          # Configuração de dependências
    └── src/
        ├── App.tsx           # Ponto de entrada do Frontend/Rotas Base
        ├── components/       # Componentes React
        └── services/         # Serviços de chamadas HTTP (API)
```
