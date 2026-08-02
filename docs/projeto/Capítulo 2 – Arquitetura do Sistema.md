# Capítulo 2 – Arquitetura do Sistema

---

# 2.1 Objetivo da Arquitetura

A arquitetura do AREA foi projetada para atender quatro princípios fundamentais.

## Separação de responsabilidades

Cada módulo possui apenas uma responsabilidade.

A captura não conhece a interface.

A interface não conhece a exportação.

A exportação não conhece o Chrome.

Todos conversam através de modelos de domínio.

---

## Baixo acoplamento

Toda regra de negócio deve permanecer independente da extensão.

Embora o MVP seja implementado como uma Chrome Extension, o núcleo da aplicação deverá poder ser reutilizado futuramente por:

- Firefox
- Edge
- Electron
- Importação HAR
- CLI
- Desktop

Isso significa que somente uma pequena camada conhecerá as APIs do Chrome.

---

## Processamento local

Toda informação permanecerá na máquina do usuário.

Nenhum dado será enviado para servidores externos.

Todo processamento deverá ocorrer em memória.

---

## Arquitetura orientada a eventos

A captura produz eventos.

Os demais módulos apenas reagem.

Nenhum módulo realiza polling.

---

# 2.2 Visão Geral

```
                           Chrome

                              │

                 Chrome Debugger Protocol

                              │

                              ▼

                   Capture Service

                              │

                    Request Events

                              ▼

                     Session Store

                              │

               ┌──────────────┼──────────────┐

               ▼              ▼              ▼

         Inspector UI     Sanitizer     Export Engine

               │              │              │

               └──────────────┼──────────────┘

                              ▼

                           Usuário
```

Toda comunicação ocorre através da Session Store.

Nenhum módulo acessa outro diretamente.

---

# 2.3 Componentes

O sistema será dividido em sete componentes.

```
AREA

├── Capture Engine

├── Session Store

├── Inspector

├── Sanitizer

├── Export Engine

├── UI

└── Settings
```

---

# 2.4 Capture Engine

Responsável exclusivamente por conversar com o Chrome.

Ele:

- conecta ao chrome.debugger
- inicia captura
- escuta eventos
- reconstrói request
- reconstrói response
- envia eventos para Session Store

Ele NÃO possui interface.

Ele NÃO exporta.

Ele NÃO sanitiza.

---

Responsabilidade única:

> Obter informações do navegador.

---

# 2.5 Session Store

A Session Store é o coração da aplicação.

Todos os módulos utilizam essa estrutura.

Ela mantém:

- chamadas capturadas
- chamadas selecionadas
- filtros
- agrupamentos
- estado da interface

Nenhum módulo poderá armazenar cópias dos objetos.

Toda leitura será realizada através da Store.

---

## Estrutura

```
Session

├── Requests

├── Filters

├── Groups

├── Selection

└── UI State
```

---

# 2.6 Inspector

O Inspector substitui o Preview tradicional.

A ideia é transformar cada requisição em um documento navegável.

Ao clicar em uma request o usuário abrirá uma nova visão composta por abas.

```
┌──────────────────────────────────────────┐

GET /users/15

───────────────────────────────────────────

 Overview

 Request

 Response

 Schema

 Export Preview

 Raw

───────────────────────────────────────────

```

O Inspector nunca altera dados.

Ele apenas apresenta informações.

---

## Aba Overview

Resumo da chamada.

Exemplo:

```
GET

/api/users/15

Status: 200

Tempo: 185 ms

Mime:

application/json

Tamanho:

12 KB

```

Objetivo:

Permitir identificar rapidamente a chamada.

---

## Aba Request

Mostra:

Headers

Query Parameters

Path Parameters

Body

JSON formatado.

---

## Aba Response

Mostra:

Status

Headers

Body

JSON formatado.

Se não for JSON:

Texto bruto.

---

## Aba Schema

Esta aba não mostra os dados reais.

Ela mostra apenas a estrutura.

Exemplo:

Original

```
{
    "id":15,
    "name":"Carlos",
    "active":true
}
```

Schema

```
{
    "id":"integer",
    "name":"string",
    "active":"boolean"
}
```

Esta será provavelmente a aba mais utilizada.

---

## Aba Export Preview

Mostra exatamente o conteúdo que será exportado.

Exemplo:

```
POST /login

Request

curl ...

Response

{
...
}
```

Isso evita exportações incorretas.

---

## Aba Raw

Mostra exatamente os bytes capturados.

Sem qualquer modificação.

Utilizada para depuração.

---

# 2.7 Sanitizer

Recebe objetos da Session Store.

Produz um novo objeto.

Jamais modifica o original.

```
Original

↓

Sanitizer

↓

Schema
```

O resultado será utilizado apenas para:

Inspector

Exportação

---

# 2.8 Export Engine

Recebe apenas chamadas selecionadas.

Nunca exporta automaticamente.

Fluxo:

```
Selection

↓

Sanitizer

↓

Exporter

↓

Arquivo
```

Os formatos do MVP serão:

- Markdown
- JSON
- cURL

Cada exportador será independente.

---

# 2.9 Configurações

O módulo Settings controla preferências do usuário.

Exemplo:

```
Ignorar imagens

Ignorar fontes

Agrupar por método

Sanitizar JWT

Tema escuro
```

As configurações não fazem parte da sessão.

Elas permanecem persistidas.

---

# 2.10 Fluxo da Captura

```
Usuário

↓

Seleciona aba

↓

Capture Engine

↓

chrome.debugger.attach()

↓

Network.enable()

↓

Recebe eventos

↓

Reconstrói request

↓

Reconstrói response

↓

Grava na Session Store

↓

UI atualiza automaticamente
```

Nenhum botão de atualizar será necessário.

---

# 2.11 Fluxo do Inspector

```
Usuário

↓

Clique na request

↓

Inspector abre

↓

Overview

↓

Request

↓

Response

↓

Schema

↓

Export Preview
```

Cada aba é carregada sob demanda.

Isso evita renderizações desnecessárias.

---

# 2.12 Fluxo da Exportação

```
Usuário

↓

Seleciona chamadas

↓

Adicionar à Exportação

↓

Session Store

↓

Sanitizer

↓

Export Engine

↓

Arquivo
```

---

# 2.13 Eventos do Sistema

Toda comunicação ocorre por eventos.

```
RequestStarted

↓

RequestFinished

↓

RequestUpdated

↓

SelectionChanged

↓

FilterChanged

↓

GroupChanged

↓

ExportStarted

↓

ExportFinished
```

Cada componente apenas escuta eventos.

---

# 2.14 Responsabilidades

| Componente | Responsabilidade |
|------------|------------------|
| Capture Engine | Capturar dados |
| Session Store | Persistência em memória |
| Inspector | Visualização |
| Sanitizer | Remover dados sensíveis |
| Export Engine | Gerar arquivos |
| UI | Navegação |
| Settings | Preferências |

---

# 2.15 Estrutura de Diretórios

```
src/

capture/

debugger/

events/

store/

models/

services/

sanitizer/

exporters/

ui/

components/

pages/

hooks/

utils/

settings/

assets/
```

Cada diretório possui responsabilidade única.

---

# 2.16 Tecnologias

## Runtime

- Chrome Extension Manifest V3

## Linguagem

- TypeScript

## UI

- React

## Build

- Vite

## Estado

- Zustand

## Editor JSON

- Monaco Editor

## Formatação

- Prettier

## Lint

- ESLint

## Testes

- Vitest

---

# 2.17 Decisões Arquiteturais

Durante o MVP serão adotadas as seguintes decisões.

### Não utilizar backend.

### Não utilizar banco de dados.

### Não sincronizar informações.

### Não utilizar bibliotecas de captura externas.

### Utilizar exclusivamente Chrome DevTools Protocol.

### Processar tudo em memória.

### Exportar apenas por ação explícita do usuário.

---

# 2.18 Evolução da Arquitetura

A arquitetura foi projetada para crescer.

Novos módulos poderão ser adicionados sem modificar os existentes.

Exemplos:

- OpenAPI Generator
- IA
- Replay Engine
- HAR Importer
- Session Compare
- Timeline
- Plugin System

Todos consumirã̃o a mesma Session Store.

```
                 Session Store

      ┌────────────┼──────────────┐

      ▼            ▼              ▼

Inspector     Exporters      OpenAPI

      ▼            ▼              ▼

 Timeline     AI Engine      Replay
```

---

# 2.19 Critérios de Aceite

A arquitetura será considerada correta quando:

- nenhum módulo conhecer detalhes internos de outro módulo;
- toda captura ocorrer através do Capture Engine;
- toda informação passar pela Session Store;
- o Inspector funcionar apenas como consumidor de dados;
- os exportadores puderem ser substituídos sem alterar a captura;
- a adição de um novo formato de exportação não exigir alterações no Inspector nem no Capture Engine.
