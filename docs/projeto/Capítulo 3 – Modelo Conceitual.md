# Capítulo 3 – Modelo Conceitual

---

# 3.1 Objetivo

Este capítulo descreve o modelo conceitual do AREA.

Seu objetivo é definir os conceitos fundamentais do produto, independentemente da tecnologia utilizada.

Nenhuma decisão deste capítulo depende de:

- React
- TypeScript
- Chrome
- Manifest V3
- Zustand

Ele descreve apenas o domínio do problema.

---

# 3.2 O Fluxo Mental do Produto

O AREA não é um capturador de tráfego.

Também não é um exportador de requisições.

Ele é um ambiente para construção de documentação de APIs.

Todo o sistema gira em torno deste fluxo.

```
Navegação

↓

Captura

↓

Análise

↓

Organização

↓

Documentação

↓

Exportação
```

A captura é apenas o primeiro passo.

O verdadeiro produto é a documentação produzida.

---

# 3.3 Conceitos Fundamentais

O domínio do sistema é composto por cinco conceitos principais.

```
Capture Session

Captured Requests

Workspace

Documentation

Export
```

Cada conceito possui uma responsabilidade específica.

---

# 3.4 Capture Session

A Capture Session representa uma sessão temporária de observação.

Ela existe apenas enquanto a captura está ativa.

Sua responsabilidade é armazenar todas as chamadas realizadas durante a navegação.

Ela nunca será exportada.

Ela nunca será editada.

Ela representa apenas fatos observados.

---

Exemplo

```
Capture Session

↓

147 Requests
```

---

# 3.5 Captured Request

Uma Captured Request representa uma única chamada HTTP observada.

Ela contém:

- método
- URL
- headers
- request body
- response body
- status
- tempo
- mime type

Ela é imutável.

Depois de concluída, nunca mais poderá ser alterada.

---

# 3.6 Workspace

O Workspace representa o trabalho do usuário.

Ele é o centro do sistema.

Não contém requisições.

Contém referências para requisições.

O Workspace é editável.

O usuário pode:

- adicionar endpoints
- remover endpoints
- alterar ordem
- editar títulos
- adicionar notas (versão futura)

---

Enquanto a Session representa "o que aconteceu",

o Workspace representa

"o que será documentado".

---

# 3.7 Workspace Item

Cada item do Workspace referencia exatamente uma Captured Request.

```
Workspace

↓

Workspace Item

↓

Captured Request
```

Nunca existe cópia.

A Request permanece na Capture Session.

---

Cada Workspace Item possui metadados próprios.

No MVP:

- título personalizado

Versões futuras:

- descrição
- tags
- exemplos
- observações

---

# 3.8 Inspector

O Inspector é a principal interface do usuário.

Ele transforma uma Captured Request em um documento navegável.

O Inspector nunca altera informações.

Ele apenas consulta.

---

O Inspector é composto pelas seguintes abas.

```
Overview

Request

Response

Schema

Export Preview

Raw
```

---

Overview

Resumo da chamada.

---

Request

Dados enviados.

---

Response

Dados recebidos.

---

Schema

Representação sanitizada.

---

Export Preview

Como aparecerá na documentação.

---

Raw

Conteúdo original.

---

# 3.9 Documentation

A Documentation não é um arquivo.

Ela é um conceito.

Representa tudo aquilo que o usuário construiu no Workspace.

No futuro poderá ser convertida para:

Markdown

OpenAPI

HTML

PDF

Postman

Insomnia

---

# 3.10 Export

Export é apenas uma transformação.

```
Workspace

↓

Markdown
```

Ou

```
Workspace

↓

JSON
```

Ou

```
Workspace

↓

cURL
```

O Export nunca altera o Workspace.

---

# 3.11 Modelo Conceitual

```
                Capture Session

                        │

             Captured Requests

                        │

                  Inspector

                        │

      Adicionar ao Workspace

                        │

                   Workspace

                        │

                 Documentation

                        │

                    Export
```

---

# 3.12 Princípios do Domínio

## Single Source of Truth

A única fonte de verdade é a Capture Session.

---

## Referência ao invés de cópia

Workspace nunca copia dados.

---

## Separação entre captura e documentação

Capturar não significa documentar.

---

## Documentação é construída

Nunca é produzida automaticamente.

---

## Exportação é descartável

O Workspace continua existindo após exportar.

---

# 3.13 Estados

Capture Session

```
Idle

Capturing

Finished
```

Captured Request

```
Pending

Completed

Failed
```

Workspace

```
Empty

Editing

Ready

Exporting
```

---

# 3.14 Regras de Negócio

RN-001

Toda Request pertence exatamente a uma Capture Session.

---

RN-002

Workspace nunca contém cópias.

---

RN-003

Uma Request pode aparecer apenas uma vez no Workspace.

---

RN-004

Exportar nunca remove itens do Workspace.

---

RN-005

Schema nunca modifica Request.

---

RN-006

O Inspector nunca altera dados capturados.

---

RN-007

Toda exportação utiliza exclusivamente o Workspace.

---

# 3.15 Evolução do Produto

A arquitetura foi desenhada para suportar futuras entidades.

```
Collection

Project

OpenAPI

Timeline

Replay

AI Assistant
```

Nenhuma dessas entidades faz parte do MVP.

Entretanto, todas poderão ser adicionadas sem modificar o modelo conceitual apresentado neste capítulo.
