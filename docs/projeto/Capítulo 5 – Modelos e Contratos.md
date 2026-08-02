5.1 Objetivo
Este capítulo define as interfaces, os tipos e os contratos centrais do AREA em TypeScript.

Ele atua como a única fonte de verdade para as estruturas de dados que trafegam entre a captura, os serviços, as stores e a interface. Nenhuma implementação poderá subverter ou flexibilizar os modificadores de acesso (como readonly) definidos neste documento.

O código especificado aqui pertence ao Core da aplicação e independe do React ou de qualquer outra biblioteca de interface.

5.2 Tipos Base e Identificadores (Aliases)
Para tornar o código autodocumentado e evitar a passagem acidental de IDs errados em funções, utilizaremos Type Aliases para todos os identificadores.

TypeScript
// src/core/models/types.ts

export type RequestId = string;
export type WorkspaceItemId = string;
export type Timestamp = number; // Milliseconds epoch

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS' | 'HEAD';

export type HttpHeaders = Record<string, string>;

export interface NameValuePair {
  name: string;
  value: string;
}
5.3 Modelos de Captura (Domain Models)
A entidade central da captura é a CapturedRequest. Conforme definido na arquitetura (AR-001), ela deve ser absolutamente imutável após sua conclusão.

TypeScript
// src/core/models/CapturedRequest.ts

export type RequestStatus = 'pending' | 'completed' | 'failed';

export interface RequestPayload {
  readonly headers: HttpHeaders;
  readonly body?: string | null;
  readonly queryParameters?: NameValuePair[];
  readonly mimeType?: string;
  readonly size: number; // bytes
}

export interface ResponsePayload {
  readonly status: number;
  readonly statusText: string;
  readonly headers: HttpHeaders;
  readonly body?: string | null;
  readonly mimeType?: string;
  readonly size: number; // bytes
}

export interface CapturedRequest {
  readonly id: RequestId;
  readonly method: HttpMethod;
  readonly url: string;
  readonly status: RequestStatus;
  
  readonly request: RequestPayload;
  readonly response?: ResponsePayload; // Opcional até que a requisição seja concluída
  
  readonly timing: {
    readonly startTime: Timestamp;
    readonly endTime?: Timestamp;
    readonly duration?: number; // ms
  };
  
  readonly error?: string;
}
5.4 Modelos do Workspace
O Workspace representa o trabalho de documentação. O WorkspaceItem faz referência à CapturedRequest, mas nunca a copia (AR-002).

TypeScript
// src/core/models/Workspace.ts

export interface WorkspaceItem {
  readonly id: WorkspaceItemId;
  readonly requestId: RequestId; // Referência direta à CaptureStore
  readonly title: string; // Título customizado pelo usuário
  readonly order: number; // Posição na lista de documentação
  readonly tags?: string[];
  readonly notes?: string; // Para futuras anotações Markdown do usuário
}

export interface Workspace {
  readonly items: WorkspaceItem[];
  readonly name: string;
  readonly lastUpdatedAt: Timestamp;
}
5.5 Modelos de Sanitização e Schema
A representação estrutural de um JSON (o esqueleto) não guarda dados reais, apenas os tipos inferidos.

TypeScript
// src/core/schema/SchemaModels.ts

export type SchemaType = 
  | 'string' 
  | 'number' 
  | 'integer' 
  | 'boolean' 
  | 'null' 
  | 'object' 
  | 'array' 
  | 'unknown';

export interface SchemaNode {
  readonly type: SchemaType;
  readonly isOptional?: boolean; // Usado na inferência de múltiplas chamadas
  
  // Se for type === 'object'
  readonly properties?: Record<string, SchemaNode>;
  
  // Se for type === 'array'
  readonly items?: SchemaNode; 
  
  // Metadados para engenharia reversa (ex: detectado como UUID)
  readonly format?: 'uuid' | 'email' | 'date-time' | 'jwt'; 
}

export interface SanitizedRequest {
  readonly requestSchema?: SchemaNode;
  readonly responseSchema?: SchemaNode;
  readonly sanitizedHeaders: HttpHeaders; // Headers sem tokens/cookies
}
5.6 Contratos de Estado (Stores)
O estado do sistema será dividido seguindo o Capítulo 4A. Os tipos abaixo representam a árvore de estado de cada Store.

TypeScript
// src/core/stores/StoreContracts.ts

export type CaptureStatus = 'idle' | 'attaching' | 'capturing' | 'paused' | 'stopping' | 'stopped';

export interface CaptureStoreState {
  readonly status: CaptureStatus;
  readonly requests: Record<RequestId, CapturedRequest>; // Acesso O(1)
  readonly requestIds: RequestId[]; // Mantém a ordem cronológica
  readonly totalSizeCaptured: number;
}

export interface WorkspaceStoreState {
  readonly items: Record<WorkspaceItemId, WorkspaceItem>;
  readonly itemIds: WorkspaceItemId[]; // Define a ordenação do Workspace
  readonly isExporting: boolean;
}

export type InspectorTab = 'overview' | 'request' | 'response' | 'schema' | 'export-preview' | 'raw';

export interface InspectorStoreState {
  readonly activeRequestId: RequestId | null;
  readonly activeTab: InspectorTab;
  readonly isInspectorOpen: boolean;
}

export interface SettingsStoreState {
  readonly theme: 'light' | 'dark' | 'system';
  readonly autoGroupRequests: boolean;
  readonly hideAuthorization: boolean;
  readonly hideCookies: boolean;
  readonly ignoredDomains: string[];
}
5.7 Contratos de Eventos (Events)
Baseado no Capítulo 4B. Utilizaremos Discriminated Unions para garantir que o Event Dispatcher lide com os payloads corretos em tempo de compilação.

TypeScript
// src/core/events/EventContracts.ts

export type AppEvent =
  // Capture Events
  | { type: 'CaptureStarted' }
  | { type: 'CaptureStopped' }
  | { type: 'RequestCaptured'; payload: { request: CapturedRequest } }
  | { type: 'RequestCompleted'; payload: { request: CapturedRequest } }
  
  // Workspace Events
  | { type: 'WorkspaceItemAdded'; payload: { item: WorkspaceItem } }
  | { type: 'WorkspaceItemRemoved'; payload: { itemId: WorkspaceItemId } }
  | { type: 'WorkspaceItemRenamed'; payload: { itemId: WorkspaceItemId; newTitle: string } }
  | { type: 'WorkspaceReordered'; payload: { newItemIds: WorkspaceItemId[] } }
  
  // Export Events
  | { type: 'ExportStarted' }
  | { type: 'ExportFinished'; payload: { format: string; byteSize: number } }
  
  // Inspector & UI Events
  | { type: 'InspectorOpened'; payload: { requestId: RequestId } }
  | { type: 'InspectorClosed' };
5.8 Contratos de Comandos (Commands)
Comandos representam a intenção do usuário. Eles são enviados da UI para os Services.

TypeScript
// src/core/commands/CommandContracts.ts

export type AppCommand =
  // Capture Commands
  | { type: 'StartCapture' }
  | { type: 'StopCapture' }
  | { type: 'ClearSession' }
  
  // Workspace Commands
  | { type: 'AddRequestToWorkspace'; payload: { requestId: RequestId } }
  | { type: 'RemoveFromWorkspace'; payload: { itemId: WorkspaceItemId } }
  | { type: 'RenameWorkspaceItem'; payload: { itemId: WorkspaceItemId; title: string } }
  | { type: 'ReorderWorkspace'; payload: { sourceIndex: number; destinationIndex: number } }
  
  // Inspector Commands
  | { type: 'OpenInspector'; payload: { requestId: RequestId } }
  | { type: 'CloseInspector' }
  | { type: 'ChangeInspectorTab'; payload: { tab: InspectorTab } }
  
  // Export Commands
  | { type: 'ExportWorkspace'; payload: { format: 'markdown' | 'json' | 'curl' | 'openapi' } };
5.9 Interfaces dos Serviços (Ports)
Para garantir o baixo acoplamento estipulado no Core Architecture, os serviços assinarão interfaces estritas.

TypeScript
// src/core/services/ServiceContracts.ts

export interface IWorkspaceService {
  execute(command: Extract<AppCommand, { type: 'AddRequestToWorkspace' | 'RemoveFromWorkspace' | 'RenameWorkspaceItem' | 'ReorderWorkspace' }>): void;
}

export interface ISanitizerService {
  /**
   * Recebe uma requisição imutável e retorna uma estrutura sanitizada contendo
   * apenas esquemas e cabeçalhos limpos, sem alterar o objeto original.
   */
  sanitizeRequest(request: CapturedRequest, settings: SettingsStoreState): SanitizedRequest;
}

export interface IExportService {
  /**
   * Constrói a exportação final buscando os dados estruturais via SanitizerService.
   */
  export(format: 'markdown' | 'json' | 'curl', workspace: WorkspaceStoreState, captureStore: CaptureStoreState): Promise<Blob>;
}
5.10 Critérios de Aceite
Os contratos definidos neste capítulo serão considerados validados quando:

Nenhuma propriedade das entidades de Domínio (CapturedRequest, SchemaNode) permitir mutação (readonly obrigatório e validado pelo compilador).

As Stores (CaptureStoreState, WorkspaceStoreState) não possuírem dados duplicados (WorkspaceItem deve conter apenas IDs de Request).

Todos os Comandos e Eventos estiverem unificados através de Discriminated Unions, obrigando o TypeScript a verificar os payloads em blocos switch/case.

Nenhuma interface do Core importar bibliotecas do ecossistema React, Chrome Extesions ou DOM (window, document).

Considerações sobre esta etapa
Com esses contratos, o TypeScript funcionará como o "cão de guarda" da sua arquitetura. Se o OpenCode tentar fazer um request.url = 'novo' ou tentar colocar a requisição inteira dentro do Workspace, o linter do TS vai quebrar o build na hora.