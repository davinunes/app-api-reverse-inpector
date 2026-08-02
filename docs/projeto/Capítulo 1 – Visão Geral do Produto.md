# AREA - API Reverse Engineering Assistant

> MVP Technical Specification
>
> Versão: 0.1
>
> Status: Em desenvolvimento
>
> Autor: Projeto Open Source
>
> Documento: Especificação Técnica do MVP

---

# Capítulo 1 – Visão Geral do Produto

## 1.1 Introdução

O AREA (API Reverse Engineering Assistant) é uma extensão para Google Chrome destinada à captura, inspeção, sanitização e exportação de chamadas HTTP realizadas por aplicações web.

Diferentemente de ferramentas tradicionais como o Network Panel do Chrome DevTools, Charles Proxy ou Fiddler, o AREA possui foco específico na reconstrução da documentação de APIs cuja especificação original encontra-se indisponível, incompleta ou inexistente.

O objetivo principal do projeto não é substituir ferramentas de inspeção de tráfego, mas oferecer um ambiente otimizado para engenharia reversa de APIs REST, permitindo que desenvolvedores produzam documentação técnica consistente a partir da observação do tráfego de rede.

O MVP será implementado exclusivamente como uma extensão para Google Chrome utilizando Manifest V3 e Chrome DevTools Protocol.

---

# 1.2 Problema

É extremamente comum encontrar APIs que apresentam uma ou mais das situações abaixo:

- inexistência de Swagger/OpenAPI;
- documentação desatualizada;
- documentação incompleta;
- endpoints internos não documentados;
- documentação inacessível ao desenvolvedor;
- APIs legadas sem qualquer especificação.

Nesses casos, normalmente o desenvolvedor precisa utilizar o painel Network do Chrome para descobrir:

- endpoints;
- parâmetros;
- headers;
- payloads;
- formato das respostas.

Embora o painel Network seja excelente para depuração, ele não foi desenvolvido para documentar APIs.

Entre suas limitações estão:

- não permite selecionar um subconjunto de chamadas para exportação;
- exporta HAR contendo muito mais informações do que o necessário;
- não sanitiza informações sensíveis;
- não gera documentação;
- não resume estruturas JSON;
- não identifica padrões entre endpoints.

Como consequência, grande parte da documentação acaba sendo produzida manualmente.

---

# 1.3 Objetivo do Produto

O AREA pretende reduzir drasticamente o tempo necessário para documentar APIs observadas em produção ou em ambientes de homologação.

O produto deverá permitir que o usuário:

- capture chamadas HTTP;
- selecione apenas as chamadas relevantes;
- visualize request e response;
- remova informações sensíveis;
- reduza grandes respostas ao seu layout estrutural;
- exporte somente o material selecionado.

O foco principal do MVP será produzir artefatos úteis para engenharia reversa.

---

# 1.4 Público-alvo

O produto destina-se principalmente a:

### Desenvolvedores Backend

Profissionais que precisam compreender APIs existentes.

### Desenvolvedores Frontend

Necessitam identificar contratos entre frontend e backend.

### Analistas de Integração

Precisam documentar integrações entre sistemas.

### Consultores

Realizam migrações de sistemas sem documentação.

### Equipes de Sustentação

Precisam compreender sistemas legados.

---

# 1.5 Objetivos do MVP

O MVP deverá ser pequeno, porém completo.

Ao final da implementação será possível:

✔ Capturar chamadas HTTP.

✔ Visualizar chamadas.

✔ Filtrar chamadas.

✔ Selecionar múltiplas chamadas.

✔ Visualizar Preview.

✔ Sanitizar JSON.

✔ Exportar documentação.

O MVP não pretende resolver todos os problemas de engenharia reversa.

Seu objetivo é validar a arquitetura principal do sistema.

---

# 1.6 Não Objetivos

Os itens abaixo NÃO fazem parte do MVP.

- Replay de requisições
- Comparação entre sessões
- IA para geração automática de documentação
- Exportação OpenAPI
- Exportação Postman
- Exportação Insomnia
- Histórico permanente
- Plugin System
- Comparação de versões
- Timeline avançada
- Captura WebSocket
- Captura GraphQL especializada
- Captura gRPC

Esses recursos serão considerados após validação do MVP.

---

# 1.7 Filosofia do Produto

Durante todo o desenvolvimento deverão ser respeitados os seguintes princípios.

## Simplicidade

O sistema deve possuir o menor número possível de telas.

## Velocidade

A abertura da extensão deve ser instantânea.

O usuário não deve perceber atrasos durante a captura.

## Não intrusivo

A extensão nunca deverá modificar requisições.

Ela será exclusivamente observadora.

## Privacidade

Nenhuma informação capturada poderá ser enviada para servidores externos.

Todo processamento ocorrerá localmente.

Nenhuma telemetria será implementada.

## Controle do usuário

Nada será exportado automaticamente.

O usuário sempre escolherá exatamente quais chamadas deseja documentar.

---

# 1.8 Escopo Funcional

O MVP contempla apenas cinco grandes módulos.

## Captura

Responsável por observar as chamadas HTTP.

---

## Cache

Responsável por armazenar temporariamente os dados capturados.

---

## Interface

Responsável por apresentar as chamadas e permitir seleção.

---

## Sanitização

Responsável por remover dados sensíveis e resumir respostas.

---

## Exportação

Responsável pela geração dos artefatos finais.

---

# 1.9 Fluxo Geral

O fluxo principal do produto será:

```

Abrir extensão

↓

Selecionar aba

↓

Iniciar captura

↓

Navegar normalmente pelo sistema

↓

Chamadas entram no cache

↓

Usuário aplica filtros

↓

Seleciona chamadas

↓

Visualiza Preview

↓

Exporta documentação

↓

Encerrar sessão

```

---

# 1.10 Definições

## Request

Mensagem enviada ao servidor.

## Response

Mensagem recebida do servidor.

## Endpoint

Combinação entre método HTTP e URL.

Exemplo:

GET /users

POST /login

---

## Sessão

Conjunto de chamadas capturadas enquanto a extensão permanece ativa.

---

## Schema

Representação estrutural de um JSON.

Exemplo:

```
{
    "id": "integer",
    "name": "string",
    "active": "boolean"
}
```

---

## Sanitização

Processo de remoção ou substituição de informações sensíveis preservando apenas a estrutura dos dados.

---

# 1.11 Critérios de Sucesso

O MVP será considerado bem-sucedido quando permitir que um desenvolvedor consiga documentar uma API REST simples sem utilizar o painel Network do Chrome.

Para isso deverão ser atendidos os seguintes critérios:

- captura estável;
- interface responsiva;
- seleção múltipla;
- preview funcional;
- exportação correta;
- sanitização consistente.

---

# 1.12 Próximos Capítulos

Os próximos capítulos detalharão a implementação completa do MVP.

Capítulo 2 – Arquitetura

Capítulo 3 – Modelo de Domínio

Capítulo 4 – Engine de Captura

Capítulo 5 – Interface

Capítulo 6 – Sanitização

Capítulo 7 – Exportadores

Capítulo 8 – Roadmap e Critérios de Aceite