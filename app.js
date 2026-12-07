// =============================================================
// app.js — lógica da aplicação (CRUD via API REST do Supabase)
//
// O Supabase expõe cada tabela como um endpoint REST (PostgREST):
//   GET    /rest/v1/livros            -> lista registros   (READ)
//   POST   /rest/v1/livros            -> cria registro     (CREATE)
//   PATCH  /rest/v1/livros?id=eq.5    -> altera registro   (UPDATE)
//   DELETE /rest/v1/livros?id=eq.5    -> exclui registro   (DELETE)
// O filtro "id=eq.5" significa "onde id é igual a 5".
// =============================================================

// URL base do endpoint da tabela
const API_URL = `${SUPABASE_URL}/rest/v1/${TABELA}`;

// Cabeçalhos exigidos pelo Supabase em todas as requisições
const HEADERS = {
  "apikey": SUPABASE_KEY,
  "Authorization": `Bearer ${SUPABASE_KEY}`,
  "Content-Type": "application/json",
  // Pede para o Supabase devolver o registro criado/alterado no corpo da resposta
  "Prefer": "return=representation"
};

// ---------- Referências aos elementos da página ----------
const form          = document.getElementById("formLivro");
const campoId       = document.getElementById("id");
const campoTitulo   = document.getElementById("titulo");
const campoAutor    = document.getElementById("autor");
const campoTipo     = document.getElementById("tipo");
const campoVolume   = document.getElementById("volume");
const campoEditora  = document.getElementById("editora");
const campoStatus   = document.getElementById("status");
const campoNota     = document.getElementById("nota");
const btnSalvar     = document.getElementById("btnSalvar");
const btnCancelar   = document.getElementById("btnCancelar");
const btnAtualizar  = document.getElementById("btnAtualizar");
const tituloForm    = document.getElementById("tituloFormulario");
const corpoTabela   = document.getElementById("corpoTabela");
const caixaMensagem = document.getElementById("mensagem");
const campoBusca    = document.getElementById("busca");
const contador      = document.getElementById("contador");
const textoVazio    = document.getElementById("vazio");
const textoCarreg   = document.getElementById("carregando");

// Cópia local dos registros (usada pela busca e para preencher o formulário na edição)
let livros = [];

// =============================================================
// Função genérica de requisição
// Centraliza o fetch, o tratamento de erros HTTP e a leitura do JSON.
// =============================================================
async function requisicao(url, opcoes = {}) {
  const resposta = await fetch(url, { headers: HEADERS, ...opcoes });

  // resposta.ok é true para status 200–299
  if (!resposta.ok) {
    let detalhe = "";
    try {
      const corpo = await resposta.json();
      detalhe = corpo.message || corpo.hint || "";
    } catch { /* corpo sem JSON */ }
    throw new Error(`Erro ${resposta.status}${detalhe ? ": " + detalhe : ""}`);
  }

  // DELETE sem "return=representation" pode vir vazio; aqui tratamos os dois casos
  const texto = await resposta.text();
  return texto ? JSON.parse(texto) : null;
}

// =============================================================
// READ — GET: busca todos os registros, do mais recente ao mais antigo
// =============================================================
async function listarLivros() {
  textoCarreg.classList.remove("oculto");
  try {
    livros = await requisicao(`${API_URL}?select=*&order=created_at.desc`, { method: "GET" });
    renderizarTabela();
  } catch (erro) {
    mostrarMensagem("Não foi possível carregar as obras. " + erro.message, "erro");
  } finally {
    textoCarreg.classList.add("oculto");
  }
}

// =============================================================
// CREATE — POST: envia um novo registro
// =============================================================
async function cadastrarLivro(dados) {
  const [criado] = await requisicao(API_URL, {
    method: "POST",
    body: JSON.stringify(dados)
  });
  return criado;
}

// =============================================================
// UPDATE — PATCH: altera somente os campos enviados do registro com o id informado
// =============================================================
async function atualizarLivro(id, dados) {
  const [atualizado] = await requisicao(`${API_URL}?id=eq.${id}`, {
    method: "PATCH",
    body: JSON.stringify(dados)
  });
  return atualizado;
}

// =============================================================
// DELETE — DELETE: remove o registro com o id informado
// =============================================================
async function excluirLivro(id) {
  await requisicao(`${API_URL}?id=eq.${id}`, { method: "DELETE" });
}

// =============================================================
// Validação dos campos do formulário
// Retorna os dados prontos para envio, ou null se houver erro.
// =============================================================
function validarFormulario() {
  limparErros();
  let valido = true;

  const titulo  = campoTitulo.value.trim();
  const autor   = campoAutor.value.trim();
  const volume  = campoVolume.value.trim();
  const nota    = campoNota.value.trim();

  // Campos obrigatórios
  if (titulo === "") {
    marcarErro(campoTitulo, "erro-titulo", "Informe o título.");
    valido = false;
  } else if (titulo.length < 2) {
    marcarErro(campoTitulo, "erro-titulo", "O título deve ter pelo menos 2 caracteres.");
    valido = false;
  }

  if (autor === "") {
    marcarErro(campoAutor, "erro-autor", "Informe o autor.");
    valido = false;
  }

  // Volume: opcional, mas se preenchido deve ser inteiro positivo
  if (volume !== "" && (!Number.isInteger(Number(volume)) || Number(volume) < 1)) {
    marcarErro(campoVolume, "erro-volume", "O volume deve ser um número inteiro maior que zero.");
    valido = false;
  }

  // Nota: opcional, mas se preenchida deve ser inteiro de 0 a 10
  if (nota !== "" && (!Number.isInteger(Number(nota)) || Number(nota) < 0 || Number(nota) > 10)) {
    marcarErro(campoNota, "erro-nota", "A nota deve ser um número inteiro de 0 a 10.");
    valido = false;
  }

  if (!valido) {
    mostrarMensagem("Corrija os campos destacados antes de salvar.", "erro");
    return null;
  }

  // Monta o objeto com os mesmos nomes das colunas da tabela.
  // Campos opcionais vazios são enviados como null.
  return {
    titulo,
    autor,
    tipo:    campoTipo.value,
    volume:  volume === "" ? null : Number(volume),
    editora: campoEditora.value.trim() || null,
    status:  campoStatus.value,
    nota:    nota === "" ? null : Number(nota)
  };
}

function marcarErro(campo, idErro, texto) {
  campo.classList.add("invalido");
  document.getElementById(idErro).textContent = texto;
}

function limparErros() {
  form.querySelectorAll(".invalido").forEach(el => el.classList.remove("invalido"));
  form.querySelectorAll(".erro").forEach(el => (el.textContent = ""));
}

// =============================================================
// Envio do formulário: decide entre CREATE e UPDATE
// =============================================================
form.addEventListener("submit", async (evento) => {
  evento.preventDefault();             // impede o recarregamento da página

  const dados = validarFormulario();
  if (!dados) return;                  // dados inválidos: não envia nada

  const id = campoId.value;
  btnSalvar.disabled = true;           // evita clique duplo durante o envio

  try {
    if (id) {
      await atualizarLivro(id, dados);
      mostrarMensagem(`"${dados.titulo}" foi atualizado com sucesso!`, "sucesso");
    } else {
      await cadastrarLivro(dados);
      mostrarMensagem(`"${dados.titulo}" foi cadastrado com sucesso!`, "sucesso");
    }
    sairDoModoEdicao();
    await listarLivros();
  } catch (erro) {
    mostrarMensagem("Erro ao salvar: " + erro.message, "erro");
  } finally {
    btnSalvar.disabled = false;
  }
});

// =============================================================
// Modo de edição: preenche o formulário com o registro escolhido
// =============================================================
function entrarNoModoEdicao(id) {
  const livro = livros.find(l => l.id === id);
  if (!livro) return;

  limparErros();
  campoId.value      = livro.id;
  campoTitulo.value  = livro.titulo;
  campoAutor.value   = livro.autor;
  campoTipo.value    = livro.tipo;
  campoVolume.value  = livro.volume ?? "";
  campoEditora.value = livro.editora ?? "";
  campoStatus.value  = livro.status;
  campoNota.value    = livro.nota ?? "";

  tituloForm.textContent = "Editar obra";
  btnSalvar.textContent  = "Salvar alterações";
  btnCancelar.classList.remove("oculto");
  form.scrollIntoView({ behavior: "smooth" });
  campoTitulo.focus();
}

function sairDoModoEdicao() {
  form.reset();
  campoId.value = "";
  limparErros();
  tituloForm.textContent = "Cadastrar obra";
  btnSalvar.textContent  = "Cadastrar";
  btnCancelar.classList.add("oculto");
}

// "Cancelar edição" e "Limpar" deixam o formulário pronto para um novo cadastro
btnCancelar.addEventListener("click", sairDoModoEdicao);
document.getElementById("btnLimpar").addEventListener("click", sairDoModoEdicao);

// =============================================================
// Exclusão com confirmação
// =============================================================
async function confirmarExclusao(id) {
  const livro = livros.find(l => l.id === id);
  if (!livro) return;

  if (!confirm(`Deseja realmente excluir "${livro.titulo}"?`)) return;

  try {
    await excluirLivro(id);
    // Se o registro excluído estava sendo editado, limpa o formulário
    if (String(campoId.value) === String(id)) sairDoModoEdicao();
    mostrarMensagem(`"${livro.titulo}" foi excluído.`, "sucesso");
    await listarLivros();
  } catch (erro) {
    mostrarMensagem("Erro ao excluir: " + erro.message, "erro");
  }
}

// =============================================================
// Montagem da tabela na tela
// =============================================================
function renderizarTabela() {
  const termo = campoBusca.value.trim().toLowerCase();

  // Filtro local por título ou autor
  const filtrados = livros.filter(l =>
    l.titulo.toLowerCase().includes(termo) || l.autor.toLowerCase().includes(termo)
  );

  contador.textContent = livros.length;
  textoVazio.classList.toggle("oculto", filtrados.length > 0);

  corpoTabela.innerHTML = filtrados.map(l => `
    <tr>
      <td><strong>${escaparHTML(l.titulo)}</strong></td>
      <td>${escaparHTML(l.autor)}</td>
      <td>${escaparHTML(l.tipo)}</td>
      <td>${l.volume ?? "—"}</td>
      <td>${escaparHTML(l.editora ?? "—")}</td>
      <td><span class="badge ${classeStatus(l.status)}">${escaparHTML(l.status)}</span></td>
      <td>${l.nota ?? "—"}</td>
      <td class="acoes">
        <button class="btn btn-pequeno btn-editar"  data-acao="editar"  data-id="${l.id}">Editar</button>
        <button class="btn btn-pequeno btn-excluir" data-acao="excluir" data-id="${l.id}">Excluir</button>
      </td>
    </tr>
  `).join("");
}

// Delegação de eventos: um único listener trata os botões de todas as linhas
corpoTabela.addEventListener("click", (evento) => {
  const botao = evento.target.closest("button[data-acao]");
  if (!botao) return;
  const id = Number(botao.dataset.id);
  if (botao.dataset.acao === "editar")  entrarNoModoEdicao(id);
  if (botao.dataset.acao === "excluir") confirmarExclusao(id);
});

function classeStatus(status) {
  if (status === "Lendo") return "badge-lendo";
  if (status === "Lido")  return "badge-lido";
  return "badge-quero";
}

// Evita que textos digitados pelo usuário sejam interpretados como HTML (proteção contra XSS)
function escaparHTML(texto) {
  return String(texto)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// =============================================================
// Mensagens de sucesso/erro (somem sozinhas após alguns segundos)
// =============================================================
let temporizadorMensagem;
function mostrarMensagem(texto, tipo) {
  caixaMensagem.textContent = texto;
  caixaMensagem.className = `mensagem ${tipo}`;
  clearTimeout(temporizadorMensagem);
  temporizadorMensagem = setTimeout(() => caixaMensagem.classList.add("oculto"), 5000);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ---------- Outros eventos ----------
campoBusca.addEventListener("input", renderizarTabela);
btnAtualizar.addEventListener("click", listarLivros);

// Carrega os registros assim que a página abre
listarLivros();
