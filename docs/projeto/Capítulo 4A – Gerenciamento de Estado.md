# Capítulo 4A – Gerenciamento de Estado (State Management)

---

# 4A.1 Objetivo

Este capítulo define como o estado da aplicação será organizado.

Seu objetivo é impedir que regras de negócio sejam misturadas com estados de interface.

Toda informação armazenada pelo sistema deverá pertencer claramente a uma das categorias apresentadas neste capítulo.

---

# 4A.2 Filosofia

O AREA trabalha com dois tipos distintos de estado.

```
Domain State

↓

Informações do sistema
```

```
UI State

↓

Forma como o usuário está visualizando o sistema
```

Esses dois estados nunca deverão ser misturados.

---

# 4A.3 Domain State

O Domain State representa fatos.

Exemplos.

- Requests capturadas

- Workspace

- Configurações

- Estatísticas

Esses dados representam conhecimento.

---

# 4A.4 UI State

O UI State representa apenas preferências temporárias de visualização.

Exemplos.

- aba aberta

- item selecionado

- painel expandido

- posição da rolagem

- filtros ativos

- largura das colunas

Nada disso altera o domínio.

---

# 4A.5 Stores do Sistema

O MVP possuirá quatro Stores principais.

```
CaptureStore

WorkspaceStore

InspectorStore

SettingsStore
```

Cada Store possui responsabilidade única.

---

# 4A.6 CaptureStore

Responsável por armazenar todas as informações observadas durante a captura.

Contém.

```
Requests

Capture Status

Statistics
```

Nunca contém.

```
Workspace

Inspector

Configurações
```

---

# 4A.7 WorkspaceStore

Responsável pela documentação em construção.

Contém.

```
Workspace Items

Ordem

Metadados
```

Nunca contém.

```
Requests completas
```

Apenas referências.

---

# 4A.8 InspectorStore

Responsável exclusivamente pelo estado do Inspector.

Contém.

```
CapturedRequest atualmente aberta

Aba ativa

Seções expandidas

Posição da rolagem

Filtros locais

Modo de visualização
```

Nunca contém dados capturados.

Apenas referências.

---

Exemplo.

```
InspectorStore

↓

RequestId

↓

CaptureStore

↓

CapturedRequest
```

---

# 4A.9 SettingsStore

Responsável pelas preferências do usuário.

Exemplos.

```
Tema

Idioma

Sanitização

Ocultar Authorization

Ocultar Cookies

Agrupamento padrão
```

Persistido utilizando chrome.storage.

---

# 4A.10 Relação entre Stores

```
                    CaptureStore

                    Requests

                        │

                        ▼

                InspectorStore

                        │

                        ▼

                WorkspaceStore

                        │

                        ▼

                  ExportService



             SettingsStore

               (Global)
```

Observe.

As Stores não dependem umas das outras.

Elas compartilham apenas referências.

---

# 4A.11 Ownership

Cada Store possui apenas um tipo de objeto.

```
CaptureStore

↓

CapturedRequest
```

```
WorkspaceStore

↓

WorkspaceItem
```

```
InspectorStore

↓

InspectorState
```

```
SettingsStore

↓

Settings
```

Nenhum objeto pertence a duas Stores.

---

# 4A.12 Atualizações

As atualizações seguem um fluxo único.

```
Evento

↓

Store

↓

UI
```

Jamais.

```
UI

↓

Store

↓

Store
```

As Stores nunca se atualizam diretamente.

---

# 4A.13 Comunicação

Sempre através de eventos.

Exemplo.

```
RequestCompleted

↓

CaptureStore

↓

Inspector atualizado
```

Outro exemplo.

```
WorkspaceItemAdded

↓

WorkspaceStore

↓

Workspace renderizado
```

---

# 4A.14 Estado do Inspector

O Inspector possui seu próprio ciclo de vida.

```
Closed

↓

Opening

↓

Ready

↓

Viewing

↓

Closing
```

Esse estado nunca interfere na captura.

---

# 4A.15 Estado da Captura

```
Idle

↓

Attaching

↓

Capturing

↓

Paused

↓

Stopping

↓

Stopped
```

A captura continua funcionando mesmo que o Inspector esteja fechado.

---

# 4A.16 Estado do Workspace

```
Empty

↓

Editing

↓

Ready

↓

Exporting
```

A exportação nunca altera os estados anteriores.

---

# 4A.17 Persistência

Cada Store possui comportamento diferente.

CaptureStore.

```
Memória apenas.
```

WorkspaceStore.

```
Memória apenas (MVP).
```

InspectorStore.

```
Memória apenas.
```

SettingsStore.

```
chrome.storage.local
```

---

# 4A.18 Regras Arquiteturais

ST-001

Uma Store nunca modifica outra Store.

---

ST-002

Stores nunca conhecem React.

---

ST-003

Stores nunca renderizam interface.

---

ST-004

Stores nunca executam exportação.

---

ST-005

Toda Store pode ser testada isoladamente.

---

ST-006

InspectorStore nunca armazena objetos completos.

Sempre referências.

---

ST-007

WorkspaceStore nunca altera Requests.

---

ST-008

CaptureStore nunca conhece Workspace.

---

# 4A.19 Critérios de Aceite

A arquitetura de estado será considerada correta quando.

- nenhuma Store possuir dupla responsabilidade;

- o fechamento do Inspector não interromper a captura;

- a captura continuar funcionando enquanto o Workspace é reorganizado;

- seja possível substituir React por outro framework sem alterar as Stores;

- todas as Stores possam ser testadas isoladamente;

- o Domain State permaneça completamente desacoplado do UI State.