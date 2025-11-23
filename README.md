# 🎵 Pilar da Música

**Plataforma interativa de ensino musical com IA Gemini**

Uma aplicação web moderna para aprendizado progressivo de instrumentos musicais (Guitarra, Baixo e Bateria), com geração dinâmica de conteúdo através da API Gemini e recomendações personalizadas por IA.

---

## ✨ Características

- 🎸 **Três trilhas de aprendizado**: Guitarra, Baixo e Bateria
- 🧠 **IA Integrada**: Geração automática de novas aulas com Gemini API
- 🎨 **Temas dinâmicos**: Visual muda de acordo com o instrumento selecionado
- 📚 **Sistema de módulos**: Aulas organizadas em blocos progressivos de 5
- ✅ **Acompanhamento de progresso**: Marque aulas concluídas e desbloqueie novos módulos
- 💬 **Recomendações personalizadas**: Chat com IA para orientações específicas
- 📱 **Responsivo**: Interface adaptada para desktop e mobile

---

## 🚀 Como usar

### Pré-requisitos
- Node.js (v16+ recomendado)
- Chave da API Gemini ([obtenha aqui](https://makersuite.google.com/app/apikey))

### Instalação

1. **Clone o repositório**
   ```bash
   git clone https://github.com/AdrieliLocatelli/Pilar-da-Musica.git
   cd Pilar-da-Musica
   ```

2. **Instale as dependências**
   ```bash
   npm install
   ```

3. **Configure a API Key**
   
   Crie um arquivo `.env` na raiz do projeto:
   ```env
   GEMINI_API_KEY=sua_chave_aqui
   ```

4. **Inicie o servidor**
   ```bash
   npm start
   ```

5. **Acesse no navegador**
   ```
   http://localhost:3000
   ```

---

## 🎯 Como funciona

### Sistema de Progressão
- Cada instrumento possui módulos com 5 aulas cada
- Complete uma aula marcando o checkbox
- Ao completar 5 aulas, o próximo módulo é desbloqueado automaticamente
- Gere novas aulas dinamicamente com o botão "Gerar mais aulas"

### Chat com IA
- Marque as aulas que está estudando
- Faça perguntas específicas sobre seu aprendizado
- Receba recomendações personalizadas baseadas no seu progresso

### Temas Visuais
- **Azul**: Tema Guitarra
- **Roxo**: Tema Baixo  
- **Rosa**: Tema Bateria

---

## 📁 Estrutura do Projeto

```
├── gerador.js                # Servidor Node.js e API endpoints
├── baseDeConhecimento.json   # Base de dados das aulas (JSON dinâmico)
├── public/
│   ├── index.html           # Interface HTML
│   ├── app.js               # Lógica frontend
│   └── styles.css           # Estilos e temas
├── package.json             # Dependências
└── .env                     # Variáveis de ambiente (criar)
```

---

## 🛠️ Tecnologias

- **Frontend**: HTML5, CSS3, JavaScript
- **Backend**: Node.js
- **IA**: Google Gemini API (gemini-2.5-flash-preview-09-2025)
- **Persistência**: JSON

---

## 🎓 Projeto Imersão Dev Alura + Google

Este projeto foi desenvolvido como parte da **Imersão Dev Alura + Google**, demonstrando integração avançada com a API Gemini para geração de conteúdo educacional dinâmico.

---


