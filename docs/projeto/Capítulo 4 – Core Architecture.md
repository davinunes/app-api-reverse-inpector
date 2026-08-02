# Capítulo 4 – Core Architecture

---

# 4.1 Objetivo

Este capítulo define a arquitetura interna do AREA.

O objetivo é especificar como os componentes do sistema se comunicam, quais responsabilidades pertencem a cada módulo e quais regras arquiteturais deverão ser respeitadas durante toda a implementação.

Ao final deste capítulo deverá ser possível implementar o núcleo da aplicação sem qualquer decisão adicional de arquitetura.

---

# 4.2 Princípios

O Core deverá obedecer aos seguintes princípios.

## Single Source of Truth

Cada informação deverá existir em apenas um lugar.

Nenhuma duplicação de estado será permitida.

---

## Event Driven

Toda alteração no sistema deverá ser propagada por eventos.

Nenhum componente poderá realizar polling.

---

## Imutabilidade

Após finalizada, uma CapturedRequest nunca poderá ser modificada.

Qualquer transformação (Schema, Preview, Export) produzirá novos objetos.

---

## Independência de Framework

O Core não conhece:

- React
- HTML
- CSS
- Chrome DevTools Panel

O Core é uma biblioteca TypeScript pura.

---

## Baixo Acoplamento

Os módulos comunicam-se apenas por contratos.

Nenhum módulo pode acessar diretamente estruturas internas de outro.

---

# 4.3 Visão Geral

```
                  Chrome Debugger

                         │

                Capture Manager

                         │

                Event Dispatcher

                         │

        ┌────────────────┴───────────────┐

        ▼                                ▼

   Capture Store                  Workspace Store

        │                                │

        ▼                                ▼

 Inspector Service              Workspace Service

        │                                │

        └──────────────┬─────────────────┘

                       ▼

                 Export Service

                       ▼

                  File Generator
```

---

# 4.4 Camadas

O Core será dividido em cinco camadas.

```
Infrastructure

↓

Capture

↓

Stores

↓

Services

↓

Presentation
```

Cada camada só conhece a imediatamente inferior.

---

# 4.5 Infrastructure

Responsável exclusivamente por comunicação com APIs externas.

Exemplos:

- chrome.debugger
- chrome.storage
- chrome.downloads

Nenhuma regra de negócio poderá existir nesta camada.

---

# 4.6 Capture Layer

Responsável por reconstruir as chamadas HTTP.

Responsabilidades:

- Attach ao debugger
- Enable Network
- Receber eventos
- Reconstruir Request
- Reconstruir Response
- Publicar eventos

Ela nunca conversa com a UI.

---

# 4.7 Event Dispatcher

O Event Dispatcher é o barramento interno do sistema.

Todos os módulos publicam eventos.

Todos os módulos escutam eventos.

Nenhum módulo conhece outro diretamente.

Eventos do MVP:

```
CaptureStarted

CaptureStopped

RequestCreated

RequestUpdated

RequestCompleted

WorkspaceItemAdded

WorkspaceItemRemoved

WorkspaceReordered

ExportStarted

ExportFinished

SettingsChanged
```

---

# 4.8 Capture Store

Responsável por armazenar tudo que foi capturado.

Contém exclusivamente:

- Requests
- Estatísticas
- Estado da captura

Nunca contém:

- UI
- Workspace
- Exportação

---

Representação:

```
CaptureStore

Requests

Statistics

CaptureStatus
```

---

# 4.9 Workspace Store

Responsável pela documentação em construção.

Contém:

- Workspace Items
- Ordem
- Estado do Workspace

Não contém Requests.

Apenas referências.

```
WorkspaceStore

Workspace Items

↓

CapturedRequestId
```

---

# 4.10 Services

Toda regra de negócio deverá existir em Services.

O MVP possuirá os seguintes serviços.

```
InspectorService

WorkspaceService

SanitizerService

SchemaService

ExportService

SettingsService
```

---

# 4.11 Inspector Service

Responsável por produzir as visualizações.

Recebe:

CapturedRequest

Produz:

Overview

Schema

Export Preview

Raw

Nunca modifica a Request.

---

# 4.12 Workspace Service

Responsável por todas as operações do Workspace.

Adicionar.

Remover.

Reordenar.

Renomear.

Validar duplicidade.

---

# 4.13 Sanitizer Service

Recebe objetos.

Produz novos objetos sanitizados.

Jamais altera o original.

```
CapturedRequest

↓

SanitizedRequest
```

---

# 4.14 Schema Service

Transforma JSON em Schema.

```
{
"id":15,
"name":"Carlos"
}
```

↓

```
{
"id":"integer",
"name":"string"
}
```

Esse serviço nunca conhece Export.

---

# 4.15 Export Service

Recebe apenas o Workspace.

Fluxo.

```
Workspace

↓

InspectorService

↓

Sanitizer

↓

Exporter

↓

Arquivo
```

Ele nunca acessa diretamente o Capture Store.

---

# 4.16 Comunicação

Nenhum componente poderá chamar outro diretamente.

Errado.

```
Inspector

↓

Workspace
```

Correto.

```
Inspector

↓

Evento

↓

Workspace
```

---

# 4.17 Ownership

Cada objeto possui um único dono.

CapturedRequest

↓

Capture Store

Workspace

↓

Workspace Store

Settings

↓

Settings Store

Nunca existirão múltiplos proprietários.

---

# 4.18 Ciclo de Vida

```
Chrome

↓

CaptureManager

↓

CapturedRequest

↓

CaptureStore

↓

Inspector

↓

Workspace

↓

Export

↓

Arquivo
```

---

# 4.19 Estados

CaptureManager

```
Idle

Attaching

Capturing

Stopping

Stopped
```

Workspace

```
Empty

Editing

Ready

Exporting
```

---

# 4.20 Dependências

Permitidas.

```
UI

↓

Services

↓

Stores

↓

Infrastructure
```

Proibidas.

```
Store

↓

UI
```

```
Infrastructure

↓

React
```

```
Exporter

↓

CaptureManager
```

---

# 4.21 Regras Arquiteturais

AR-001

CapturedRequest é imutável.

---

AR-002

Workspace contém apenas referências.

---

AR-003

Services nunca armazenam estado.

---

AR-004

Stores nunca executam lógica de negócio.

---

AR-005

Infrastructure nunca conhece regras do domínio.

---

AR-006

Toda comunicação ocorre por eventos.

---

AR-007

Todo processamento de Schema é determinístico.

---

AR-008

Exportadores nunca modificam o Workspace.

---

# 4.22 Estrutura de Diretórios

```
src/

core/

capture/

events/

stores/

services/

models/

schema/

sanitizer/

exporters/

infrastructure/

chrome/

downloads/

storage/

ui/

hooks/

components/

pages/

devtools/

background/
```

---

# 4.23 Critérios de Aceite

A arquitetura será considerada correta quando:

- o Core puder ser executado sem React;
- a UI puder ser substituída sem alterar o Core;
- um novo exportador puder ser criado sem alterar o CaptureManager;
- o Workspace puder evoluir independentemente da captura;
- nenhuma Store possuir regras de negócio;
- todos os Services forem stateless;
- a comunicação ocorrer exclusivamente por eventos ou chamadas de serviço bem definidas.