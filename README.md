# Minha Biblioteca — Gerenciamento de Mangás e Livros

**Disciplina:** Programação para Internet II — Ciência da Computação (IFTM Campus Ituiutaba)
**Aluno:** André Luiz Dias Moreira
**Modalidade:** Atividade avaliativa individual

## 1. Descrição

Aplicação Web para gerenciar uma coleção pessoal de mangás, livros, HQs e light novels. O usuário pode cadastrar obras, consultar a lista, editar e excluir registros. Os dados ficam em um banco de dados **Supabase** (PostgreSQL), acessado pelo JavaScript por meio da **API REST** do Supabase, sem que o usuário precise abrir o banco diretamente.

## 2. Tecnologias

- **HTML5**: estrutura da página, formulário e tabela.
- **CSS3**: layout responsivo (CSS Grid e Flexbox), cores e mensagens.
- **JavaScript (puro)**: validação, manipulação do DOM e requisições HTTP com `fetch` e `async/await`.
- **Supabase**: banco PostgreSQL com API REST gerada automaticamente (PostgREST).

## 3. Estrutura dos arquivos

| Arquivo | Função |
|---|---|
| `index.html` | Interface: formulário de cadastro/edição, busca, tabela de registros e área de mensagens |
| `style.css` | Estilos visuais da aplicação |
| `config.js` | URL do projeto Supabase, chave pública (anon) e nome da tabela |
| `app.js` | Lógica: funções CRUD, validação, montagem da tabela e mensagens |
| `supabase.sql` | Script que cria a tabela, as políticas de acesso e registros de exemplo |

## 4. Tabela no Supabase

**Nome da tabela:** `livros`

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `id` | bigint (identity, PK) | automático | Identificador único |
| `titulo` | text | sim | Título da obra |
| `autor` | text | sim | Autor(a) |
| `tipo` | text | sim | `Mangá`, `Livro`, `HQ` ou `Light Novel` |
| `volume` | integer | não | Número do volume (maior que 0) |
| `editora` | text | não | Editora |
| `status` | text | sim | `Quero ler`, `Lendo` ou `Lido` |
| `nota` | integer | não | Avaliação de 0 a 10 |
| `created_at` | timestamptz | automático | Data e hora do cadastro |

As restrições (`not null`, `check`) também ficam no banco, então dados inválidos são recusados mesmo se alguém contornar a validação da página.

## 5. Operações CRUD e métodos HTTP

Endpoint base: `https://<projeto>.supabase.co/rest/v1/livros`

| Operação | Método | Requisição | Função em `app.js` |
|---|---|---|---|
| READ | `GET` | `?select=*&order=created_at.desc` | `listarLivros()` |
| CREATE | `POST` | corpo JSON com os campos | `cadastrarLivro()` |
| UPDATE | `PATCH` | `?id=eq.<id>` + corpo JSON | `atualizarLivro()` |
| DELETE | `DELETE` | `?id=eq.<id>` | `excluirLivro()` |

Todas as requisições enviam os cabeçalhos `apikey`, `Authorization: Bearer <chave>`, `Content-Type: application/json` e `Prefer: return=representation`. Esse último faz o Supabase devolver o registro criado ou alterado. As quatro passam pela função `requisicao()`, que confere `resposta.ok` e transforma respostas de erro em mensagens legíveis.

## 6. Funcionamento

1. Ao abrir a página, `listarLivros()` faz um `GET` e preenche a tabela.
2. **Cadastrar:** o usuário preenche o formulário e clica em *Cadastrar*. A página valida os campos e envia um `POST`.
3. **Editar:** o botão *Editar* de uma linha preenche o formulário com aquele registro e guarda o `id` num campo oculto. Com o `id` preenchido, *Salvar alterações* envia um `PATCH`.
4. **Excluir:** o botão *Excluir* pede confirmação e envia um `DELETE`.
5. Depois de cada operação a lista é recarregada e aparece uma mensagem verde (sucesso) ou vermelha (erro).
6. O campo de busca filtra a tabela por título ou autor, sem consultar o banco de novo.

## 7. Validação e mensagens

- Título (mínimo 2 caracteres) e autor são obrigatórios.
- Volume, se preenchido, deve ser inteiro maior que zero; nota, se preenchida, inteiro de 0 a 10.
- Campos inválidos ficam destacados em vermelho com uma explicação, e nada é enviado ao banco.
- Falhas de rede ou do Supabase mostram uma mensagem com o código e o motivo do erro.
- O botão *Salvar* fica desativado durante o envio para evitar cadastro duplicado.
- Os textos exibidos na tabela passam por `escaparHTML()` para evitar injeção de HTML (XSS).

## 8. Como executar

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Em **SQL Editor**, rode o conteúdo de `supabase.sql`.
3. Em **Project Settings > API**, copie a *Project URL* e a chave *anon public* para `config.js`.
4. Abra `index.html` no navegador (ou use a extensão *Live Server* do VS Code).
