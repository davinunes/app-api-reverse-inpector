# Capítulo 4B – Command & Event Architecture

---

# 4B.1 Objetivo

Este capítulo define o fluxo interno de execução do AREA.

Seu objetivo é estabelecer como as ações do usuário percorrem o sistema até produzirem alterações de estado e atualizações na interface.

Toda operação do sistema deverá seguir exatamente o mesmo padrão.

```
Command

↓

Service

↓

Store

↓

Event

↓

UI
```

Nenhuma exceção será permitida.

---

# 4B.2 Motivação

Durante o crescimento de aplicações é comum que componentes da interface alterem diretamente estruturas internas.

Exemplo inadequado.

```
Botão

↓

WorkspaceStore.add()
```

Esse padrão produz:

- forte acoplamento;
- baixa testabilidade;
- dificuldade para adicionar auditoria;
- dificuldade para adicionar histórico;
- regras duplicadas.

Para evitar esses problemas, o AREA utilizará uma arquitetura baseada em Commands e Events.

---

# 4B.3 Conceitos

O sistema trabalha com apenas dois tipos de mensagens.

## Commands

Representam uma intenção.

Sempre significam:

> "Eu quero que algo aconteça."

Exemplos.

```
StartCapture

StopCapture

OpenInspector

AddToWorkspace

RemoveFromWorkspace

ExportWorkspace
```

Commands nunca representam fatos.

---

## Events

Representam acontecimentos.

Sempre significam:

> "Algo já aconteceu."

Exemplos.

```
CaptureStarted

CaptureStopped

RequestCompleted

WorkspaceItemAdded

WorkspaceItemRemoved

WorkspaceExported
```

Events nunca alteram regras de negócio.

Eles apenas notificam o restante do sistema.

---

# 4B.4 Fluxo Geral

Todo fluxo segue exatamente esta sequência.

```
Usuário

↓

UI

↓

Command

↓

Service

↓

Store

↓

Event

↓

UI
```

Esse fluxo nunca deverá ser invertido.

---

# 4B.5 Fluxo da Captura

```
StartCaptureCommand

↓

CaptureService

↓

CaptureStore

↓

CaptureStartedEvent

↓

Toolbar

↓

Status = Capturando
```

---

Quando uma Request termina.

```
Chrome Debugger

↓

CaptureService

↓

CaptureStore

↓

RequestCompletedEvent

↓

Lista atualizada
```

---

# 4B.6 Fluxo do Inspector

```
OpenInspectorCommand

↓

InspectorService

↓

InspectorStore

↓

InspectorOpenedEvent

↓

Inspector renderizado
```

Fechamento.

```
CloseInspectorCommand

↓

InspectorService

↓

InspectorStore

↓

InspectorClosedEvent
```

---

# 4B.7 Fluxo do Workspace

Adicionar.

```
AddToWorkspaceCommand

↓

WorkspaceService

↓

WorkspaceStore

↓

WorkspaceItemAddedEvent

↓

Workspace atualizado
```

---

Remover.

```
RemoveWorkspaceItemCommand

↓

WorkspaceService

↓

WorkspaceStore

↓

WorkspaceItemRemovedEvent
```

---

Renomear.

```
RenameWorkspaceItemCommand

↓

WorkspaceService

↓

WorkspaceStore

↓

WorkspaceItemRenamedEvent
```

---

Mover.

```
MoveWorkspaceItemCommand

↓

WorkspaceService

↓

WorkspaceStore

↓

WorkspaceItemMovedEvent
```

---

# 4B.8 Fluxo da Exportação

```
ExportWorkspaceCommand

↓

ExportService

↓

MarkdownExporter

↓

FileSaved

↓

WorkspaceExportedEvent

↓

Toast

↓

Exportado com sucesso
```

---

# 4B.9 Responsabilidades

## Commands

Possuem apenas intenção.

Nunca possuem lógica.

---

## Services

Executam validações.

Aplicam regras.

Atualizam Stores.

---

## Stores

Persistem estado.

Jamais executam regras.

---

## Events

Notificam alterações.

Jamais executam regras.

---

## UI

Escuta Events.

Emite Commands.

Nunca altera Stores diretamente.

---

# 4B.10 Regras

Nenhum Command pode modificar uma Store.

Somente Services.

---

Nenhuma Store poderá disparar outro Command.

Stores apenas publicam Events.

---

Events nunca chamam Services.

Eles apenas notificam.

---

A UI nunca poderá modificar Stores.

Sempre utilizará Commands.

---

# 4B.11 Catálogo Inicial de Commands

## Captura

```
StartCaptureCommand

StopCaptureCommand

PauseCaptureCommand
```

---

## Inspector

```
OpenInspectorCommand

CloseInspectorCommand

SelectInspectorTabCommand
```

---

## Workspace

```
AddToWorkspaceCommand

RemoveWorkspaceItemCommand

RenameWorkspaceItemCommand

MoveWorkspaceItemCommand

ClearWorkspaceCommand
```

---

## Exportação

```
ExportWorkspaceCommand
```

---

## Configuração

```
UpdateSettingsCommand
```

---

# 4B.12 Catálogo Inicial de Events

## Captura

```
CaptureStartedEvent

CaptureStoppedEvent

CapturePausedEvent
```

---

## Requests

```
RequestCapturedEvent

RequestCompletedEvent

RequestFailedEvent
```

---

## Inspector

```
InspectorOpenedEvent

InspectorClosedEvent

InspectorTabChangedEvent
```

---

## Workspace

```
WorkspaceItemAddedEvent

WorkspaceItemRemovedEvent

WorkspaceItemMovedEvent

WorkspaceItemRenamedEvent

WorkspaceClearedEvent
```

---

## Exportação

```
WorkspaceExportStartedEvent

WorkspaceExportFinishedEvent

WorkspaceExportFailedEvent
```

---

## Configuração

```
SettingsUpdatedEvent
```

---

# 4B.13 Exemplo Completo

O usuário deseja documentar um endpoint.

Fluxo.

```
Duplo clique

↓

OpenInspectorCommand

↓

InspectorService

↓

InspectorStore

↓

InspectorOpenedEvent

↓

Inspector
```

Depois.

```
Adicionar ao Workspace

↓

AddToWorkspaceCommand

↓

WorkspaceService

↓

WorkspaceStore

↓

WorkspaceItemAddedEvent

↓

Workspace atualizado
```

Depois.

```
Exportar

↓

ExportWorkspaceCommand

↓

ExportService

↓

MarkdownExporter

↓

WorkspaceExportFinishedEvent

↓

Mensagem de sucesso
```

---

# 4B.14 Benefícios

Esta arquitetura oferece.

- baixo acoplamento;
- alta testabilidade;
- facilidade de auditoria;
- facilidade para registrar logs;
- suporte futuro a Undo/Redo;
- possibilidade de replay de comandos;
- facilidade para adicionar plugins.

---

# 4B.15 Regras Arquiteturais

CMD-001

Commands nunca alteram estado.

---

CMD-002

Services são os únicos autorizados a alterar Stores.

---

CMD-003

Stores nunca executam lógica de negócio.

---

CMD-004

Toda alteração relevante gera exatamente um Event.

---

CMD-005

Events nunca executam lógica.

---

CMD-006

A UI nunca modifica Stores diretamente.

---

CMD-007

Todo fluxo inicia em um Command.

---

CMD-008

Todo fluxo termina em um Event.

---

# 4B.16 Critérios de Aceite

A arquitetura será considerada correta quando.

- toda ação iniciada pelo usuário gerar um Command;
- toda alteração persistida gerar um Event correspondente;
- nenhum componente React conhecer diretamente uma Store;
- Services puderem ser testados isoladamente;
- Stores puderem ser testadas sem UI;
- seja possível registrar um log completo da aplicação apenas observando Commands e Events.


---

# 4B.17 Nota de Implementação

A arquitetura apresentada neste documento utiliza o termo **Service** para representar a camada responsável pela execução das regras de negócio.

Durante a implementação, é permitido substituir um Service por um ou mais **Use Cases** (Casos de Uso), desde que o comportamento externo permaneça exatamente o mesmo.

Exemplo:

```
WorkspaceService

↓

addRequest()

removeRequest()

renameItem()
```

Pode ser implementado como:

```
AddRequestToWorkspaceUseCase

RemoveWorkspaceItemUseCase

RenameWorkspaceItemUseCase
```

Essa divisão é considerada uma decisão interna de implementação e não altera a arquitetura do sistema.

Independentemente da abordagem escolhida, deverão ser preservadas as seguintes regras:

- toda ação inicia por um Command;
- toda regra de negócio é executada por uma única unidade responsável (Service ou Use Case);
- apenas Stores podem persistir estado;
- toda alteração relevante gera um Event correspondente.

O objetivo desta flexibilidade é permitir que a implementação evolua para arquiteturas mais granulares, como Clean Architecture ou Vertical Slice Architecture, sem necessidade de alterar a especificação funcional do projeto.