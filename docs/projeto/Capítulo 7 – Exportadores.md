Capítulo 7 – Exportadores (Export Engine)
7.1 Objetivo
Este capítulo define a arquitetura e as regras de formatação do Export Engine.

Sua responsabilidade é única: ler o estado consolidado do Workspace (já processado pelo SanitizerService definido no Capítulo 6) e transformá-lo nos formatos de saída exigidos pelo MVP.

A exportação nunca altera o estado do sistema, não interrompe a captura de novas requisições e ocorre exclusivamente sob demanda do usuário.

7.2 Arquitetura de Exportação
A arquitetura dos exportadores utiliza o padrão de projeto Strategy. O ExportService recebe o comando de exportação, a referência do Workspace e delega a formatação para a classe especialista correspondente.

TypeScript
// src/core/exporters/ExportContracts.ts

export interface ExportResult {
  readonly content: string | Blob;
  readonly filename: string;
  readonly mimeType: string;
}

export interface IExporter {
  readonly formatName: string;
  export(workspace: WorkspaceStoreState, captureStore: CaptureStoreState, sanitizer: ISanitizerService, settings: SettingsStoreState): Promise<ExportResult>;
}
Os exportadores não guardam estado. Eles operam como pure functions (ou stateless services) recebendo as dependências injetadas pelo serviço principal.

7.3 Formatos Suportados (MVP)
O MVP contemplará três formatos principais, focados na praticidade para engenharia reversa.

1. cURL (Command Line Script)
Gera um script bash (.sh) contendo as chamadas prontas para serem executadas via terminal. É útil para replicação rápida e testes de integração.

Regras de Geração:

Ordenação: Segue estritamente a ordem definida pelo usuário no Workspace.

Sanitização: Se o usuário configurou hideAuthorization = true ou hideCookies = true, as flags de header geradas (-H) devem exibir <SANITIZED> ou serem omitidas (dependendo da configuração do projeto). Se for necessário um token, um comentário no topo do arquivo exportado deve avisar o usuário para substituir a variável.

Corpo (Body): Se a requisição original for POST/PUT/PATCH e o body existir, ele deve ser exportado com a flag -d e envelopado em aspas simples (').

Exemplo de Saída (cURL):

Bash
# Workspace: Autenticação
# Gerado por AREA (API Reverse Engineering Assistant)

# 1. Login
curl -X POST "https://api.empresa.com/login" \
     -H "Content-Type: application/json" \
     -d '{"username": "user", "password": "<SANITIZED>"}'

# 2. Buscar Perfil
curl -X GET "https://api.empresa.com/profile" \
     -H "Authorization: Bearer <SANITIZED>"
2. Markdown (Documentação Técnica)
Gera um arquivo .md padronizado. Este é o artefato mais importante para o desenvolvedor que precisa ler a documentação.

Regras de Geração:

O título do documento será o nome do Workspace.

Cada WorkspaceItem será um subcapítulo (##).

O título do WorkspaceItem será usado como título do subcapítulo.

O bloco de "Response Schema" deve ser construído a partir do SchemaNode (saída do SanitizerService), formatado como um bloco de código JSON para facilitar a leitura.

Os parâmetros de Query e Headers devem ser renderizados como tabelas Markdown.

Exemplo de Saída (Markdown):

Markdown
# AREA - Documentação da API

## 1. Usuários
**Método:** `GET`
**Endpoint:** `/api/users`

### Headers
| Chave | Valor |
|-------|-------|
| Accept | application/json |
| Authorization | Bearer `<SANITIZED>` |

### Response Schema (200 OK)
```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "id": { "type": "integer" },
      "name": { "type": "string" },
      "active": { "type": "boolean" }
    }
  }
}
3. JSON Dump (Backup de Sessão / Exportação Crua)
Gera um arquivo .json contendo um dump da sessão estruturada. Esse arquivo não é documentação, mas sim um formato portátil que pode ser lido por outras ferramentas ou scripts, e que no futuro será a base para a funcionalidade de "Importação de Sessão" (Rehydration).

Regras de Geração:

O arquivo deve ser um JSON válido.

Deve exportar a estrutura completa do Workspace e referenciar as estruturas sanitizadas do CaptureStore.

Os dados brutos originais (que possuíam senhas e informações de produção) não devem ser incluídos nesse dump caso a configuração de sanitização global esteja ativa. O dump exportará apenas os SchemaNodes.

7.4 Formato Futuro: OpenAPI 3.x (Parcial)
Embora não seja o foco principal do MVP de engenharia reversa para documentações não baseadas em Swagger, a arquitetura deixará um stub preparado para o exportador OpenAPI.

O SchemaNode gerado no Capítulo 6 foi deliberadamente desenhado com chaves como type, properties e items, o que torna sua tradução para OpenAPI Schema Object (components.schemas) uma conversão direta.

7.5 Processo de Download (File Generation)
O processo de entrega do arquivo não deve depender de backends. Todo arquivo será montado em memória no navegador e disparado como um download nativo.

TypeScript
// Fluxo simplificado no Service
const result: ExportResult = await exporter.export(workspace, capture, sanitizer, settings);

// Construção em memória (Blob URL)
const blob = new Blob([result.content], { type: result.mimeType });
const url = URL.createObjectURL(blob);

// Disparo utilizando a API de Downloads da Extensão Chrome
chrome.downloads.download({
  url: url,
  filename: `AREA-export-${Date.now()}.${result.filename}`,
  saveAs: true // Força o Chrome a perguntar onde salvar
});
7.6 Critérios de Aceite
O Export Engine será considerado validado quando:

Puder gerar arquivos .md, .sh (cURL) e .json sem causar o congelamento (freeze) da interface, mesmo para Workspaces com 50 endpoints.

Nenhuma exportação, independente do formato, revelar dados sensíveis caso as flags de sanitização estejam ativas.

A ordem das requisições exportadas no Markdown e cURL for exatamente idêntica à ordem disposta no Workspace na tela (respeitando o Drag and Drop estipulado no Cap 3A).

O processo for totalmente offline, utilizando Blob URLs, garantindo a promessa de privacidade (Nenhuma telemetria ou envio para nuvem).