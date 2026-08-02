# API Reverse Engineering Assistant (AREA)

## Visão Geral

AREA é uma extensão para Chrome baseada no DevTools Protocol cujo objetivo é capturar chamadas HTTP de uma aba, permitir inspeção, seleção, sanitização e exportação de um subconjunto das requisições para fins de engenharia reversa e documentação de APIs sem Swagger.

---

# Objetivos

- Capturar requests e responses em tempo real.
- Exibir interface semelhante ao Network do Chrome.
- Permitir seleção manual de chamadas.
- Exportar apenas chamadas selecionadas.
- Sanitizar dados preservando somente o layout.
- Inferir schemas a partir de múltiplas respostas.
- Gerar documentação parcial em OpenAPI.

# Não objetivos

- Interceptar/modificar tráfego.
- Atuar como proxy MITM.
- Substituir Postman ou Charles.

---

# Arquitetura

```
Chrome Extension
 ├── Capture Engine
 │    ├── chrome.debugger
 │    ├── Session Cache
 │    └── Event Stream
 ├── Analysis Engine
 │    ├── Sanitizer
 │    ├── Schema Inference
 │    ├── Endpoint Normalizer
 │    └── Exporters
 └── UI
      ├── Popup
      ├── Inspector
      ├── Timeline
      └── Settings
```

# Captura

Fonte: Chrome DevTools Protocol.

Eventos:

- Network.requestWillBeSent
- Network.responseReceived
- Network.loadingFinished

Dados armazenados:

- id
- url
- método
- status
- duração
- request headers
- response headers
- request body
- response body
- mime type
- timestamp

---

# Cache

Estrutura:

```text
Map<RequestId, RequestData>
```

Cada item possui flag `selected`.

A exportação utiliza somente itens selecionados.

---

# Interface

## Modos de visualização

Todos alternáveis (toggle):

- Fluxo cronológico
- Agrupar por método
- Agrupar por domínio
- Agrupar por endpoint normalizado
- Agrupar por status HTTP
- Sem agrupamento

Filtros:

- texto
- regex
- método
- status
- domínio
- content-type

---

# Inspector

Abas:

- Overview
- Headers
- Request
- Response
- Schema
- cURL
- Timeline

---

# Sanitização

Transformações:

- integer → "integer"
- float → "number"
- string → "string"
- bool → "boolean"
- null → null

Reconhecimento:

- uuid
- email
- cpf
- cnpj
- jwt
- base64
- hash
- ipv4
- ipv6
- url
- date
- datetime

Arrays:

```
1000 objetos

↓

1 objeto representativo
```

Objetos repetidos são colapsados.

Campos sensíveis:

- authorization
- cookie
- password
- secret
- token

Configuráveis.

---

# Inferência

Comparar múltiplas respostas do mesmo endpoint.

Exemplo:

```
GET /users/1
GET /users/2
```

Resultado:

```
id: integer
name: string
phone: string?
```

Campos opcionais marcados com `?`.

---

# Normalização

Exemplos:

```
/users/15
/users/20

↓

/users/{id}
```

Também reconhecer:

- UUID
- hash
- slug

---

# Exportadores

- cURL
- JSON
- Markdown
- OpenAPI 3.1 parcial
- HAR Slim
- ZIP

---

# Configurações

- Ignorar domínios
- Ignorar regex
- Campos sensíveis
- Perfil de sanitização
- Limite de cache
- Tema
- Agrupamento padrão

---

# Estrutura do projeto

```
src/
 capture/
 analysis/
 exporters/
 ui/
 models/
 services/
 utils/
```

---

# Tecnologias

- Manifest V3
- TypeScript
- React
- Vite
- Zustand
- Monaco Editor
- JSZip

---

# Roadmap

## Sprint 1

- Projeto base
- Manifest
- Build
- Captura via debugger

Critério:
- visualizar chamadas.

## Sprint 2

- Cache
- Lista
- Seleção
- Filtros

Critério:
- selecionar múltiplas requisições.

## Sprint 3

- Inspector
- Preview
- JSON formatado

Critério:
- visualizar request e response completos.

## Sprint 4

- Sanitização
- Inferência

Critério:
- gerar schemas sem dados reais.

## Sprint 5

- Exportadores

Critério:
- gerar cURL, JSON, Markdown e OpenAPI.

## Sprint 6

- Timeline
- Histórico
- Replay

Critério:
- reconstruir fluxo completo.

## Sprint 7

- Testes
- Performance
- Documentação

---

# Backlog Futuro

- Exportação Postman
- Exportação Insomnia
- Plugin de sanitização
- Comparação entre sessões
- Versionamento de schemas
- Sequence Diagram automático
- Dependências entre endpoints
- IA para sugerir nomes de modelos
- Geração de documentação HTML

---

# Critérios de Qualidade

- Código 100% TypeScript
- ESLint
- Prettier
- Testes unitários
- Testes integração
- Cobertura mínima 80%

---

# Visão de Longo Prazo

A extensão deve evoluir para uma plataforma independente de captura e reconstrução de contratos de APIs, permitindo importar HAR, consumir capturas de diferentes navegadores e produzir documentação técnica consistente mesmo quando a API original não possui especificação pública.
