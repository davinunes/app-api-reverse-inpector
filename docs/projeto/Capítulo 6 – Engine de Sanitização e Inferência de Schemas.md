Capítulo 6 – Engine de Sanitização e Inferência6.1 ObjetivoEste capítulo define o comportamento do coração analítico do AREA: a Engine de Sanitização e Inferência de Schemas.Seu objetivo é transformar dados reais, sensíveis e extensos capturados do tráfego HTTP em abstrações estruturais (Schemas) limpas e seguras. O resultado desse processamento é a matéria-prima que os exportadores utilizarão para gerar a documentação (Markdown, JSON, OpenAPI).Todo o processamento descrito neste capítulo deve ser estritamente puro e determinístico: para uma mesma entrada e mesmas configurações, a saída deve ser sempre idêntica, sem produzir efeitos colaterais.6.2 O Conceito de Sanitização EstruturalDiferente de sanitizadores comuns que substituem textos por asteriscos (senha123 -> ********), o AREA realiza uma Sanitização Estrutural.O objetivo não é mascarar o dado, mas descartar o dado e preservar seu tipo e formato.Exemplo prático:Entrada (Payload Real):JSON{
  "id": 1459,
  "email": "usuario@empresa.com",
  "active": true
}
Saída (SchemaNode):JSON{
  "type": "object",
  "properties": {
    "id": { "type": "integer" },
    "email": { "type": "string", "format": "email" },
    "active": { "type": "boolean" }
  }
}
O valor real (1459, usuario@...) nunca sobrevive à passagem pelo SanitizerService.6.3 Algoritmo Base de Inferência (Mapeamento de Tipos)O algoritmo de inferência funciona através da travessia recursiva (AST traversal) do payload JSON.Regras de mapeamento primário:null $\rightarrow$ { type: 'null' }true | false $\rightarrow$ { type: 'boolean' }1459 (número sem casas decimais) $\rightarrow$ { type: 'integer' }14.59 (número com casas decimais) $\rightarrow$ { type: 'number' }"texto" $\rightarrow$ { type: 'string' }[...] $\rightarrow$ { type: 'array', items: <SchemaNode> }{...} $\rightarrow$ { type: 'object', properties: <Record<string, SchemaNode>> }6.4 Reconhecimento de Padrões (Format Detection)Quando o nó é classificado como string, a engine aplica expressões regulares (Regex) para detectar formatos específicos, essenciais para uma boa documentação OpenAPI.A ordem de validação deve ser rigorosa para evitar falsos positivos:JWT: ^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$UUID (v4/v5): ^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$ (case-insensitive)Data-Hora (ISO 8601): ^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Data (YYYY-MM-DD): ^\d{4}-\d{2}-\d{2}$Email: ^[^@\s]+@[^@\s]+\.[^@\s]+$URL: ^https?://.+$Se um padrão for detectado, o nó recebe o atributo format.Exemplo: { type: 'string', format: 'uuid' }.6.5 Redução de Arrays (Collapsing)O maior problema ao documentar requisições inspecionadas no Network do Chrome é a extensão das listas. Uma resposta com 1000 registros gera milhares de linhas de JSON inútil.A Engine de Sanitização do AREA sempre reduz arrays a uma única representação representativa.Regra de Redução:O algoritmo varre todos os itens do array, deduz o schema de cada um e realiza o merge das propriedades.Exemplo de Entrada:JSON[
  { "id": 1, "nome": "A" },
  { "id": 2, "nome": "B", "idade": 30 },
  { "id": 3, "nome": "C" }
]
Saída (Array reduzido e merged):JSON{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "id": { "type": "integer" },
      "nome": { "type": "string" },
      "idade": { "type": "integer", "isOptional": true }
    }
  }
}
Note que idade foi inferido como isOptional: true porque não apareceu em todos os itens do array.6.6 Sanitização de Headers e ParâmetrosA sanitização não se aplica apenas ao corpo da requisição (Body), mas também aos Cabeçalhos (Headers) e Query Parameters.O SanitizerService aplicará filtros de redação com base no SettingsStoreState:  Regras de Redação de Headers:Se settings.hideAuthorization === true: O valor do header Authorization é substituído por Bearer <SANITIZED>.Se settings.hideCookies === true: O valor do header Cookie e Set-Cookie é substituído por <SANITIZED>.Quaisquer chaves que contenham as palavras secret, token, password, key (case-insensitive) terão seus valores substituídos por <SANITIZED>.Preservação Estrutural:Os headers não são convertidos em Schema, mas mantidos como um par Chave-Valor limpo, pois exportadores como o cURL e Markdown precisam do nome real do cabeçalho.6.7 Inferência de Múltiplas Chamadas (Workspace Merge)Um dos maiores diferenciais do AREA é a capacidade de entender que múltiplas CapturedRequests representam o mesmo Endpoint e podem ser unidas para gerar uma documentação mais precisa.  Quando o usuário agrupa chamadas no Workspace (ex: 3 requisições diferentes para GET /users/{id}), o sistema invoca a função de merge:TypeScript// Assinatura interna
function mergeSchemas(schemas: SchemaNode[]): SchemaNode;
Lógica do Merge:A base do schema resultante começa sendo o schema da primeira requisição.Compara-se recursivamente com o schema da segunda requisição.Se um campo existe em A e não em B, ele é marcado como isOptional: true.Se um campo existe em B e não em A, ele é adicionado a A e marcado como isOptional: true.Se um campo é integer em A e string em B, o tipo torna-se unknown (conflito de tipagem estrutural).6.8 Estrutura do ServiçoA implementação deve seguir estritamente o contrato abaixo.TypeScript// src/core/sanitizer/SanitizerService.ts

import { CapturedRequest, SanitizedRequest, SchemaNode } from '../models';
import { SettingsStoreState } from '../stores';

export interface ISanitizerService {
  /**
   * Converte uma CapturedRequest bruta em uma SanitizedRequest contendo
   * apenas a estrutura de dados e os metadados limpos.
   */
  sanitizeRequest(request: CapturedRequest, settings: SettingsStoreState): SanitizedRequest;
  
  /**
   * Funde múltiplos schemas do mesmo endpoint para inferir 
   * campos obrigatórios e opcionais.
   */
  mergeSchemas(schemas: SchemaNode[]): SchemaNode;
}
Nenhuma parte do serviço de sanitização fará chamadas a APIs, acessará as Stores diretamente, ou dependerá do estado do React. Os métodos recebem inputs e devolvem outputs.6.9 Critérios de AceiteO SanitizerService será considerado finalizado e aprovado quando passar nos seguintes cenários de teste unitário:Mutabilidade: Garantir que o objeto CapturedRequest original permaneceu intacto após o método sanitizeRequest ser executado.Redução: Um payload JSON de 5MB contendo um array de 100.000 objetos idênticos deve resultar em um SchemaNode de menos de 1KB e processado em menos de 50ms (eficiência do parser).Regex: Textos idênticos a UUIDs e JWTs devem receber o parâmetro format adequado no nó de saída.Header Clean: Se a configuração hideAuthorization estiver ligada, o token original de Authorization nunca pode aparecer no retorno SanitizedRequest.Recursividade Segura: A conversão de JSON para Schema não pode falhar ou entrar em loop caso o parser encontre objetos profundamente aninhados (até 50 níveis).